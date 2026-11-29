import assert from 'node:assert/strict';
import {readdir, readFile} from 'node:fs/promises';
import test from 'node:test';
import {validateOfficialFacts} from '../src/lib/official-facts-policy.mjs';
import * as cheerio from 'cheerio';
import {buildFacts, parseEight, parseDeeps, parseFaleno, parseSod, mergeFanzaFacts, unreadableFacts, resolveStudioKey, STUDIOS, compact, parseMinutes, isPrefixOnlyGuess} from '../scripts/editorial/fetch-official-facts.mjs';

const base = () => ({
  schema_version: 1,
  id: 'TEST-001',
  checked_at: '2026-11-29',
  title_ja: '題名',
  performers_ja: ['名前'],
  dates: [{type: 'official_release', label: '官方發售日', value: '2026-11-24', source: 0}],
  runtimes: [{version: 'DVD', minutes: 120, source: 0}],
  director: null,
  director_status: 'unlisted',
  series: null,
  series_status: 'unlisted',
  catalog_codes: [{version: 'DVD', code: 'TEST001'}],
  sources: [{label: '官方作品頁', url: 'https://example.com/works/detail/TEST001', checked_at: '2026-11-29'}],
  pending: [],
});

test('valid official facts pass and invalid ones throw', () => {
  assert.doesNotThrow(() => validateOfficialFacts(base(), 'TEST-001'));
  const cases = [
    (f) => { f.id = 'TEST-002'; },
    (f) => { f.sources[0].url = 'http://example.com'; },
    (f) => { f.dates[0].value = '2026-02-30'; },
    (f) => { f.dates[0].type = 'guess'; },
    (f) => { f.dates[0].source = 3; },
    (f) => { f.runtimes[0].minutes = 0; },
    (f) => { f.director_status = 'listed'; },
    (f) => { f.pending = ['director']; },
    (f) => { f.performers_ja = []; },
    (f) => { f.sources = []; },
  ];
  for (const mutate of cases) {
    const facts = base();
    mutate(facts);
    assert.throws(() => validateOfficialFacts(facts, 'TEST-001'));
  }
});

test('buildFacts keeps blank official rows as unlisted and missing rows as pending', () => {
  const parsed = {
    title: '題名',
    rows: {
      '女優': [{version: null, text: '名前', href: null}],
      '発売日': [{version: null, text: '2026年11月17日', href: 'https://example.com/works/list/date/2026-11-17'}],
      'シリーズ': [],
      '品番': [{version: 'DVD', text: 'TEST001', href: null}],
      '収録時間': [{version: 'DVD', text: '160分', href: null}],
    },
  };
  const facts = buildFacts({id: 'TEST-001', studioKey: 'S1 Style', url: 'https://example.com/x', parsed, checkedAt: '2026-11-29'});
  assert.equal(facts.series_status, 'unlisted');
  assert.equal(facts.director_status, 'pending');
  assert.deepEqual(facts.pending, ['director']);
  assert.equal(facts.dates[0].value, '2026-11-17');
  assert.equal(facts.runtimes[0].minutes, 160);
  assert.doesNotThrow(() => validateOfficialFacts(facts, 'TEST-001'));
});

test('every committed official-facts file validates and keeps its own ID', async () => {
  const files = (await readdir(new URL('../data/official-facts/', import.meta.url))).filter((file) => file.endsWith('.json'));
  for (const file of files) {
    const id = file.replace('.json', '');
    const facts = JSON.parse(await readFile(new URL(`../data/official-facts/${file}`, import.meta.url), 'utf8'));
    assert.doesNotThrow(() => validateOfficialFacts(facts, id));
  }
});

test('parseEight reads a series row whose .item sits beside an empty .td (OPPAI layout)', () => {
  const html = `<h2 class="p-workPage__title"> 題名 </h2><div class="p-workPage__table">
    <div class="item"><div class="th">シリーズ</div><div class="item"><a class="c-tag" href="https://example.com/series/1">系列名</a></div><div class="td"></div></div>
    <div class="item"><div class="th">監督</div><div class="td"></div></div></div>`;
  const parsed = parseEight(cheerio.load(html));
  assert.equal(parsed.rows['シリーズ'][0].text, '系列名');
  const facts = buildFacts({id: 'TEST-001', studioKey: 'OPPAI', url: 'https://example.com/x', parsed, checkedAt: '2026-11-29'});
  assert.equal(facts.series, '系列名');
  assert.equal(facts.series_status, 'listed');
  assert.equal(facts.director_status, 'unlisted');
});
test('resolveStudioKey uses studio aliases and prefix hints', () => {
  assert.equal(resolveStudioKey('MNGS-079', 'MOODYZ'), 'MOODYZ');
  assert.equal(resolveStudioKey('DLDSS-529', ''), 'dahlia');
  assert.equal(resolveStudioKey('MUDR-406', '無垢'), '無垢');
  assert.equal(resolveStudioKey('FNS-233', ''), 'faleno');
  assert.equal(resolveStudioKey('DAM-067', ''), null);
});

test('unreadable official facts validate and stay empty', () => {
  const facts = unreadableFacts({
    id: 'TEST-001',
    url: 'https://example.com/works/detail/TEST001',
    label: '官方作品頁',
    checkedAt: '2026-11-29',
    reason: 'official page not fetchable',
  });
  assert.equal(facts.fetch_status, 'unreadable');
  assert.deepEqual(facts.pending, ['title_ja', 'performers_ja', 'dates', 'runtimes', 'director', 'series']);
  assert.doesNotThrow(() => validateOfficialFacts(facts, 'TEST-001'));
});

test('parseDeeps reads table cells', () => {
  const html = '<h1>DVMM-457</h1><table><tr><th>発売日</th><td>2026年10月20日</td></tr><tr><th>収録時間</th><td>125分</td></tr><tr><th>監督</th><td>赤井彗星</td></tr></table>';
  const parsed = parseDeeps(cheerio.load(html));
  assert.equal(parsed.rows['発売日'][0].text, '2026年10月20日');
  assert.equal(parsed.rows['収録時間'][0].text, '125分');
  assert.equal(parsed.rows['監督'][0].text, '赤井彗星');
});

test('faleno and other official URLs use compact slugs and reject hyphenated faleno paths', () => {
  assert.equal(STUDIOS.faleno.url('FNS-233'), 'https://faleno.jp/top/works/fns233/');
  assert.equal(STUDIOS.faleno.url('FCDSS-117'), 'https://faleno.jp/top/works/fcdss117/');
  assert.equal(compact('FNS-233'), 'FNS233');
  assert.equal(compact('FCDSS-117'), 'FCDSS117');
  assert.equal(STUDIOS.Hunter.url('HUNTC-650'), 'https://hhh-av.com/works/detail/HUNTC650');
  assert.equal(STUDIOS.kawaii.url('CAWB-078'), 'https://kawaiikawaii.jp/works/detail/CAWB078');
  assert.equal(STUDIOS['ビビアン'].url('BBAN-609'), 'https://bibian-av.com/works/detail/BBAN609');
  assert.equal(STUDIOS.SOD.url('START-649'), 'https://sod-select.com/item/start-649');
  assert.equal(STUDIOS.prestige.url('ABF-383').includes('searchText=ABF-383'), true);
  assert.equal(STUDIOS.prestige.url('ABF-383').includes('/program/abf00383'), false);
});

test('resolveStudioKey covers new studios and rejects Hunter/HEYZO mismatch', () => {
  assert.equal(resolveStudioKey('HUNTC-650', 'Hunter'), 'Hunter');
  assert.equal(resolveStudioKey('HEYZO-3917', 'Hunter'), null);
  assert.equal(resolveStudioKey('CAWB-078', ''), 'kawaii');
  assert.equal(resolveStudioKey('BBAN-609', 'ビビアン'), 'ビビアン');
  assert.equal(resolveStudioKey('START-649', 'SOD'), 'SOD');
  assert.equal(resolveStudioKey('FCDSS-117', 'faleno'), 'faleno');
  assert.equal(resolveStudioKey('ABF-383', ''), 'prestige');
  assert.equal(isPrefixOnlyGuess('ABF-383', ''), true);
  assert.equal(isPrefixOnlyGuess('ABF-382', 'prestige'), false);
  assert.equal(isPrefixOnlyGuess('HUNTC-650', 'Hunter'), false);
});

test('parseMinutes accepts Japanese minutes and SOD clock time', () => {
  assert.equal(parseMinutes('120分'), 120);
  assert.equal(parseMinutes('2:00:35'), 121);
  assert.equal(parseMinutes('2:46:49'), 167);
});

test('parseFaleno reads official field list and compact-page titles', () => {
  const html = `<title>グラドルが初出勤！全力ご奉仕 美咲そのか | FALENO（ファレノ）</title>
    <ul><li class="clearfix"><span>出演女優</span><p><a>美咲そのか</a></p></li>
    <li class="clearfix"><span>収録時間</span><p>120分</p></li>
    <li class="clearfix"><span>配信日</span><p>2026/9/20</p></li>
    <li class="clearfix"><span>発売日</span><p>2026/10/08</p></li></ul>`;
  const parsed = parseFaleno(cheerio.load(html));
  assert.equal(parsed.rows['発売日'][0].text.includes('2026/10/08'), true);
  assert.equal(parsed.rows['収録時間'][0].text, '120分');
  const facts = buildFacts({id: 'FNS-233', studioKey: 'faleno', url: 'https://faleno.jp/top/works/fns233/', parsed, checkedAt: '2026-11-29'});
  assert.equal(facts.dates.find((d) => d.type === 'official_release').value, '2026-10-08');
  assert.equal(facts.dates.find((d) => d.type === 'distribution_start').value, '2026-09-20');
  assert.equal(facts.runtimes[0].minutes, 120);
  assert.equal(facts.director_status, 'pending');
  assert.doesNotThrow(() => validateOfficialFacts(facts, 'FNS-233'));
});

test('parseSod and buildFacts map 出品日 and HH:MM:SS runtime', () => {
  const html = `<title>ソープ嬢探偵風祭時姫の推理ノート主演神木麗 - SOD select</title>
    <table>
      <tr><th>メーカー</th><td>SODクリエイト</td></tr>
      <tr><th>出品日</th><td>2026年10月13日</td></tr>
      <tr><th>収録時間</th><td>2:00:35</td></tr>
      <tr><th>監督</th><td>ながしめ</td></tr>
      <tr><th>出演者</th><td>神木麗</td></tr>
      <tr><th>品番</th><td>START-649</td></tr>
    </table>`;
  const parsed = parseSod(cheerio.load(html));
  const facts = buildFacts({id: 'START-649', studioKey: 'SOD', url: 'https://sod-select.com/item/start-649', parsed, checkedAt: '2026-11-29'});
  assert.equal(facts.dates[0].type, 'official_release');
  assert.equal(facts.dates[0].label, '官方出品日');
  assert.equal(facts.dates[0].value, '2026-10-13');
  assert.equal(facts.runtimes[0].minutes, 121);
  assert.equal(facts.director, 'ながしめ');
  assert.doesNotThrow(() => validateOfficialFacts(facts, 'START-649'));
});

test('mergeFanzaFacts lists conflicting dates separately and fills a missing official director', () => {
  const official = buildFacts({
    id: 'FNS-233',
    studioKey: 'faleno',
    url: 'https://faleno.jp/top/works/fns233/',
    parsed: {
      title: '官方標題',
      rows: {
        '発売日': [{version: null, text: '2026/10/08', href: null}],
        '収録時間': [{version: null, text: '120分', href: null}],
      },
    },
    checkedAt: '2026-11-29',
  });
  const merged = mergeFanzaFacts(official, {
    parsed: {
      title: '官方標題',
      rows: {
        '発売日': [{version: null, text: '2026/10/08', href: null}],
        '収録時間': [{version: null, text: '120分', href: null}],
        '監督': [{version: null, text: 'ブーマー44', href: null}],
      },
    },
    url: 'https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=1fns233/',
    checkedAt: '2026-11-29',
  });
  assert.equal(merged.director, 'ブーマー44');
  assert.equal(merged.sources[1].label, 'FANZA 商品頁');
  assert.equal(merged.dates.length, 1);
  const conflicted = mergeFanzaFacts(buildFacts({
    id: 'FNS-233',
    studioKey: 'faleno',
    url: 'https://faleno.jp/top/works/fns233/',
    parsed: {title: '題', rows: {'発売日': [{version: null, text: '2026/10/08', href: null}]}},
    checkedAt: '2026-11-29',
  }), {
    parsed: {title: '題', rows: {'発売日': [{version: null, text: '2026/10/09', href: null}]}},
    url: 'https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=1fns233/',
    checkedAt: '2026-11-29',
  });
  assert.equal(conflicted.dates.length, 2);
  assert.deepEqual(conflicted.dates.map((d) => `${d.value}@${d.source}`).sort(), ['2026-10-08@0', '2026-10-09@1']);
  assert.doesNotThrow(() => validateOfficialFacts(merged, 'FNS-233'));
  assert.doesNotThrow(() => validateOfficialFacts(conflicted, 'FNS-233'));
});
