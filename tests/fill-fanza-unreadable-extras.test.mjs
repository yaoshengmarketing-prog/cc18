import assert from 'node:assert/strict';
import test from 'node:test';
import {
  cidCandidates,
  mapGraphqlItem,
  mapOfficialFacts,
  mergeEditionValue,
  mergeNewFields,
  parseGapList,
} from '../scripts/data/fill-fanza-unreadable-extras.mjs';

test('parseGapList reads 番號 and requested fields', () => {
  const works = parseGapList([
    '# comment',
    'AARM-370\t官方簡介、官方標籤、封面來源、FANZA 商品頁與核對日',
    'ABF-382\t配信開始日、DVD 片長、廠牌',
    '',
  ].join('\n'));
  assert.equal(works.length, 2);
  assert.equal(works[0].id, 'AARM-370');
  assert.deepEqual(works[0].fields, ['synopsis', 'tags', 'cover', 'fanza_page']);
  assert.deepEqual(works[1].fields, ['distribution_start', 'dvd_runtime', 'label']);
});

test('cidCandidates prefer video.dmm ids and FANZA 品番 over mono DVD cids', () => {
  const cids = cidCandidates('FNS-271', {
    catalog_codes: [
      {version: '官方頁', code: '1fns271'},
      {version: 'FANZA 品番', code: '1fns00271'},
    ],
    sources: [
      {url: 'https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=1fns271/'},
      {url: 'https://video.dmm.co.jp/av/content/?id=1fns00271'},
    ],
  });
  assert.equal(cids[0], '1fns00271');
  assert.ok(cids.includes('1fns271'));
  assert.ok(cids.indexOf('1fns00271') < cids.indexOf('1fns271'));
});

test('cidCandidates add mined tk prefixes for AGAV', () => {
  const cids = cidCandidates('AGAV-151');
  assert.ok(cids.includes('tkagav151'));
  assert.ok(cids.includes('tkagav00151'));
});

test('mapGraphqlItem writes official extras from a Taiwan-IP video API hit', () => {
  const facts = mapGraphqlItem('AARM-370', {
    id: 'aarm00370',
    makerContentId: 'AARM-370',
    title: 'sample',
    makerReleasedAt: '2026-10-12T15:00:00Z',
    deliveryStartDate: '2026-10-07T15:00:00Z',
    duration: 7644,
    maker: {name: 'アロマ企画'},
    genres: [{name: 'アナル'}, {name: '痴女'}],
    description: '公式の紹介文です。',
    label: {name: 'AROMA'},
    packageImage: {largeUrl: 'https://awsimgsrc.dmm.co.jp/pics_dig/digital/video/aarm00370/aarm00370pl.jpg'},
  }, '2026-12-07');
  assert.equal(facts.synopsis[0].value, '公式の紹介文です。');
  assert.equal(facts.synopsis[0].source_grade, 'A');
  assert.equal(facts.cover[0].value, 'https://awsimgsrc.dmm.co.jp/pics_dig/digital/video/aarm00370/aarm00370pl.jpg');
  assert.equal(facts.fanza_page[0].value, 'https://video.dmm.co.jp/av/content/?id=aarm00370');
  assert.equal(facts.fanza_code[0].value, 'aarm00370');
  assert.equal(facts.label[0].value, 'AROMA');
  assert.deepEqual(facts.tags[0].value, ['アナル', '痴女']);
  assert.equal(facts.distribution_start[0].value, '2026-10-08');
  assert.equal(facts.official_release[0].value, '2026-10-13');
  assert.equal(facts.streaming_runtime[0].value, 127);
  assert.equal(facts.editions[0].value.edition, 'streaming');
  assert.equal(facts.editions[0].value.minutes, 127);
  assert.equal(facts.editions[0].value.date, '2026-10-08');
  assert.equal(facts.fanza_page[0].source_url, 'https://api.video.dmm.co.jp/graphql');
  assert.equal(facts.fanza_page[0].verified_at, '2026-12-07');
});

test('mapOfficialFacts transcribes already-fetched official fields and skips unreadable sources', () => {
  const facts = mapOfficialFacts({
    id: 'ABF-382',
    checked_at: '2026-12-03',
    dates: [
      {type: 'official_release', value: '2026-09-18', source: 0},
      {type: 'distribution_start', value: '2026-09-03', source: 1},
    ],
    runtimes: [
      {version: '官方頁', minutes: 100, source: 0},
      {version: '配信版', minutes: 100, source: 1},
    ],
    catalog_codes: [{version: '官方頁', code: 'ABF-382'}],
    sources: [
      {label: 'PRESTIGE 官方作品頁', url: 'https://www.prestige-av.com/goods/example?skuId=ABF-382', checked_at: '2026-11-29'},
      {label: 'MGS動画 商品頁', url: 'https://www.mgstage.com/product/product_detail/ABF-382/', checked_at: '2026-12-03'},
    ],
  });
  assert.equal(facts.distribution_start[0].value, '2026-09-03');
  assert.equal(facts.distribution_start[0].source_url, 'https://www.mgstage.com/product/product_detail/ABF-382/');
  assert.equal(facts.distribution_start[0].verified_at, '2026-12-03');
  assert.equal(facts.dvd_runtime[0].value, 100);
  assert.equal(facts.streaming_runtime[0].value, 100);
  assert.equal(facts.dvd_code[0].value, 'ABF-382');
  assert.ok(Array.isArray(facts.editions[0].value));
  assert.deepEqual(facts.editions[0].value.map((row) => row.edition).sort(), ['dvd', 'streaming']);
  assert.equal(facts.fanza_page, undefined);
  const skipped = mapOfficialFacts({
    id: 'HEYZO-3964',
    sources: [{label: 'FANZA GraphQL（未能讀取對應商品）', url: 'https://api.video.dmm.co.jp/graphql', checked_at: '2026-12-05'}],
    dates: [{type: 'distribution_start', value: '2026-01-01', source: 0}],
  });
  assert.equal(skipped.distribution_start, undefined);
});

test('mergeNewFields keeps existing extra fields and only adds missing ones', () => {
  const merged = mergeNewFields(
    {tags: [{value: ['keep'], source_url: 'https://example.test', verified_at: '2026-12-01', source_grade: 'A'}]},
    {
      tags: [{value: ['new'], source_url: 'https://api.video.dmm.co.jp/graphql', verified_at: '2026-12-07', source_grade: 'A'}],
      synopsis: [{value: '紹介', source_url: 'https://api.video.dmm.co.jp/graphql', verified_at: '2026-12-07', source_grade: 'A'}],
    },
  );
  assert.deepEqual(merged.added, ['synopsis']);
  assert.deepEqual(merged.facts.tags[0].value, ['keep']);
  assert.equal(merged.facts.synopsis[0].value, '紹介');
});

test('mergeEditionValue combines streaming and DVD rows', () => {
  const value = mergeEditionValue(
    {edition: 'streaming', date: '2026-10-08', minutes: 127},
    {edition: 'dvd', date: '2026-10-13', minutes: 120},
  );
  assert.deepEqual(value, [
    {edition: 'streaming', date: '2026-10-08', minutes: 127},
    {edition: 'dvd', date: '2026-10-13', minutes: 120},
  ]);
});

test('mapOfficialFacts uses the work id as DVD 品番 when only a digital CID is listed', () => {
  const facts = mapOfficialFacts({
    id: 'FNS-271',
    checked_at: '2026-12-02',
    dates: [
      {type: 'official_release', value: '2026-11-19', source: 0},
      {type: 'distribution_start', value: '2026-10-15', source: 0},
    ],
    runtimes: [
      {version: '官方頁', minutes: 110, source: 0},
      {version: '配信版', minutes: 112, source: 3},
    ],
    catalog_codes: [
      {version: '官方頁', code: '1fns271'},
      {version: 'FANZA 品番', code: '1fns00271'},
    ],
    sources: [
      {label: 'faleno 官方作品頁', url: 'https://faleno.jp/top/works/fns271/', checked_at: '2026-11-29'},
      {label: 'FANZA 商品頁', url: 'https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=1fns271/', checked_at: '2026-11-29'},
      {label: 'FANZA 商品頁', url: 'https://video.dmm.co.jp/av/content/?id=1fns00271', checked_at: '2026-12-02'},
      {label: 'FANZA 公開前端 API（台灣 IP）', url: 'https://api.video.dmm.co.jp/graphql', checked_at: '2026-12-02'},
    ],
  });
  assert.equal(facts.dvd_runtime[0].value, 110);
  assert.equal(facts.dvd_code[0].value, 'FNS-271');
  assert.equal(facts.dvd_code[0].source_url, 'https://faleno.jp/top/works/fns271/');
  assert.equal(facts.fanza_code[0].value, '1fns00271');
});
