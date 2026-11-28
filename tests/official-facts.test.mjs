import assert from 'node:assert/strict';
import {readdir, readFile} from 'node:fs/promises';
import test from 'node:test';
import {validateOfficialFacts} from '../src/lib/official-facts-policy.mjs';
import * as cheerio from 'cheerio';
import {buildFacts, parseEight} from '../scripts/editorial/fetch-official-facts.mjs';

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
