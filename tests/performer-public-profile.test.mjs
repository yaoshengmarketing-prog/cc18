import assert from 'node:assert/strict';
import test from 'node:test';
import {
  EXTERNAL_LINK_REL, OFFICIAL_SOURCE_LABEL, PUBLIC_WEB_SOURCE_LABEL, accountLink, buildPublicProfile, choosePrimary, formatDateValue, isUnder18,
} from '../src/lib/performer-public-profile.mjs';

const entry = (value, grade, extra = {}) => ({
  value, source_url: `https://example.com/${grade}`, verified_at: '2026-12-07', source_grade: grade,
  ...(grade === 'C' || grade === 'D' ? {attribution: '網路公開資料整理'} : {}), ...extra,
});
const today = new Date('2026-12-07T00:00:00');

test('alias facts render object names and deduplicate string and object spellings', () => {
  const profile = buildPublicProfile({facts: {aliases: [
    entry({name: '櫻夕乃', type: 'tw_market'}, 'B', {variants: [
      entry({name: '桜ゆの'}, 'C'),
      entry({type: 'tw_market'}, 'C'),
    ]}),
    entry('櫻夕乃', 'C'),
  ]}}, {today});
  const aliases = profile.rows.find(({key}) => key === 'aliases');
  assert.deepEqual(aliases.items.map(({text}) => text), ['櫻夕乃']);
  assert.deepEqual(aliases.variants.map(({text}) => text), ['桜ゆの']);
  assert.doesNotMatch(JSON.stringify(profile), /\[object Object\]/u);
});

test('official A value wins; other values become 又譯／另有說法 without duplicates', () => {
  const chosen = choosePrimary([entry('Hatano Yui', 'C', {agreement_count: 3}), entry('KAEDE', 'A', {variants: [{value: 'Kaede Fua', source_url: 'https://v.example', label: '又譯／另有說法', source_grade: 'C'}]})]);
  assert.equal(chosen.primary.value, 'KAEDE');
  assert.deepEqual(chosen.variants.map((item) => item.value), ['Kaede Fua', 'Hatano Yui']);
});

test('without an official value the larger agreement wins, then the better grade', () => {
  assert.equal(choosePrimary([entry('甲', 'C', {agreement_count: 1}), entry('乙', 'C', {agreement_count: 3})]).primary.value, '乙');
  assert.equal(choosePrimary([entry('甲', 'C'), entry('乙', 'B')]).primary.value, '乙');
  assert.equal(choosePrimary([{value: 'x', source_url: 'not a url', source_grade: 'A'}]), null);
});

test('rows label sources, skip missing fields and never print 未知', () => {
  const profile = buildPublicProfile({id: 'cc18-tv-actor-1', facts: {
    name_ja: [entry('波多野結衣', 'A')],
    name_tw_market: [entry('波多野結衣', 'B')],
    name_official_zh: [entry('波多野結衣', 'B')],
    debut: [entry('2008-06', 'C', {note: '確切日期未確認'})],
    height_cm: [entry(163, 'A')],
    bust_cm: [entry(93, 'A')], waist_cm: [entry(59, 'A')],
    official_x: [entry('@hatano_yui', 'A')],
    official_ig: [entry('@someone', 'C')],
    birth_date: [entry('1988-05-24', 'B')],
  }}, {today});
  const byKey = Object.fromEntries(profile.rows.map((row) => [row.key, row]));
  assert.equal(byKey.name_ja.items[0].source.label, OFFICIAL_SOURCE_LABEL);
  assert.equal(byKey.name_tw_market.items[0].source.label, PUBLIC_WEB_SOURCE_LABEL);
  assert.equal(byKey.name_official_zh, undefined);
  assert.equal(byKey.debut.items[0].text, '2008年6月');
  assert.equal(byKey.debut.items[0].source.note, '確切日期未確認');
  assert.equal(byKey.height_cm.items[0].text, '163 cm');
  assert.deepEqual(byKey.measurements.items.map((item) => item.text), ['B93 cm', 'W59 cm']);
  assert.equal(byKey.official_x.items[0].href, 'https://x.com/hatano_yui');
  assert.equal(byKey.official_ig.items[0].href, 'https://www.instagram.com/someone/');
  assert.equal(byKey.hip_cm, undefined);
  assert.ok(profile.rows.every((row) => row.items.length > 0));
  assert.ok(!JSON.stringify(profile).includes('未知'));
  assert.equal(EXTERNAL_LINK_REL, 'nofollow noopener');
});

test('JSON-LD takes sameAs only from A-grade accounts and birthDate only from A/B full dates', () => {
  const base = {official_x: [entry('@a_official', 'A')], official_ig: [entry('@c_unofficial', 'C')], official_blog: [entry('Blog', 'A', {source_url: 'https://ameblo.jp/someone/'})]};
  const a = buildPublicProfile({facts: {...base, birth_date: [entry('1990-01-02', 'A')]}}, {today});
  assert.deepEqual(a.jsonld.sameAs, ['https://x.com/a_official', 'https://ameblo.jp/someone/']);
  assert.equal(a.jsonld.birthDate, '1990-01-02');
  assert.equal(buildPublicProfile({facts: {birth_date: [entry('1990-01-02', 'C')], height_cm: [entry(160, 'A')]}}, {today}).jsonld.birthDate, '');
  assert.equal(buildPublicProfile({facts: {birth_date: [entry('1990', 'A')], height_cm: [entry(160, 'A')]}}, {today}).jsonld.birthDate, '');
});

test('sameAs skips a deep blog archive URL and month-day birthdays read as 月日', () => {
  const profile = buildPublicProfile({facts: {official_blog: [entry('Blog', 'A', {source_url: 'https://blog.livedoor.jp/someone/archives/2008-10.html'})], official_x: [entry('@a_official', 'A')]}}, {today});
  assert.deepEqual(profile.jsonld.sameAs, ['https://x.com/a_official']);
  assert.equal(formatDateValue('03-20'), '3月20日');
});

test('a performer under 18 gets no block at all', () => {
  assert.equal(isUnder18('2010-01-01', today), true);
  assert.equal(isUnder18('2000-01-01', today), false);
  const profile = buildPublicProfile({facts: {name_ja: [entry('x', 'A')], birth_date: [entry('2010-05-05', 'A')]}}, {today});
  assert.equal(profile.rows.length, 0);
  assert.equal(profile.hidden, 'under_18');
});

test('account links only use plain handles or http URLs', () => {
  assert.equal(accountLink('official_x', {value: 'https://x.com/abc', source_url: 'https://x.com/abc'}).href, 'https://x.com/abc');
  assert.equal(accountLink('official_x', {value: 'javascript:alert(1)', source_url: 'https://e.com'}).href, '');
  assert.equal(accountLink('official_ig', {value: '官方 IG 說明', source_url: 'https://e.com'}).href, '');
  assert.equal(formatDateValue('2026-12-04'), '2026年12月4日');
  assert.equal(formatDateValue('11月30日'), '11月30日');
});
