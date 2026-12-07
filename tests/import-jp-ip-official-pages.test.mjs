import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {importOne, mapPage, mergeFacts, parseSavedPage} from '../scripts/data/import-jp-ip-official-pages.mjs';

const saved = (id, result = '找到', extra = '') => `番號: ${id}\n結果: ${result}\n來源: MGS動画\n網址: https://www.mgstage.com/product/product_detail/${id}/\n品番: ${id}\n標題: 「作品 ${id}」：MGS動画\n収録時間: 100min\n配信開始日: 2026/09/03\n商品発売日: 2026/09/18\nレーベル: ABSOLUTELY FANTASIA\n${extra}\n簡介:\n作品紹介。\n`;
const setup = () => {
  const root = mkdtempSync(join(tmpdir(), 'cc18-jp-import-'));
  mkdirSync(join(root, 'data/official-facts-extra'), {recursive: true});
  return root;
};

test('preserves existing facts and adds only different official values', () => {
  const root = setup();
  try {
    const path = join(root, 'data/official-facts-extra/ABF-382.json');
    const old = {value: 'old label', source_url: 'https://example.com/', verified_at: '2026-12-01', source_grade: 'D', attribution: '網路公開資料整理'};
    writeFileSync(path, JSON.stringify({schema_version: 1, id: 'ABF-382', facts: {label: [old]}}));
    const result = importOne(root, 'ABF-382.txt', saved('ABF-382'));
    const record = JSON.parse(readFileSync(path, 'utf8'));
    assert.ok(result.added.includes('label'));
    assert.deepEqual(record.facts.label[0], old);
    assert.equal(record.facts.label[1].value, 'ABSOLUTELY FANTASIA');
    assert.equal(record.facts.dvd_runtime, undefined);
    assert.equal(record.facts.streaming_runtime[0].value, 100);
    assert.deepEqual(record.facts.editions[0].value, {edition: 'streaming', date: '2026-09-03', minutes: 100});
    const bytes = readFileSync(path, 'utf8');
    assert.deepEqual(importOne(root, 'ABF-382.txt', saved('ABF-382')).added, []);
    assert.equal(readFileSync(path, 'utf8'), bytes);
  } finally { rmSync(root, {recursive: true, force: true}); }
});

test('404, missing pages, and protected works never write', () => {
  const root = setup();
  try {
    assert.match(importOne(root, 'HEYZO-3964.txt', saved('HEYZO-3964', '404')).skipped, /404/u);
    assert.match(importOne(root, 'OTIM-707.txt', saved('OTIM-707', '查不到')).skipped, /查不到/u);
    assert.equal(importOne(root, 'WAAA-699.txt', saved('WAAA-699')).skipped, 'protected');
    assert.equal(importOne(root, 'TKG-003.txt', saved('TKG-003')).skipped, 'protected');
    assert.throws(() => importOne(root, 'ABF-382.txt', saved('ABF-383')), /input ID mismatch/u);
  } finally { rmSync(root, {recursive: true, force: true}); }
});

test('DVD page maps only DVD runtime and date', () => {
  const page = parseSavedPage('番號: SPSF-71\n結果: 找到\n網址: https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=h_173spsf71/\n品番: h_173spsf71\n発売日: 2026/10/09\n収録時間: 115分\n簡介:\n作品紹介。');
  const {facts} = mapPage('SPSF-71', page);
  assert.equal(facts.dvd_runtime[0].value, 115);
  assert.equal(facts.official_release[0].value, '2026-10-09');
  assert.equal(facts.streaming_runtime, undefined);
  assert.equal(facts.distribution_start, undefined);
  assert.equal(facts.editions[0].value.edition, 'dvd');
});

test('saved MGS synopsis excludes the promotional footer', () => {
  const page = parseSavedPage(`${saved('ABF-398')}\n【期間限定！購入特典】`);
  assert.equal(page.synopsis, '作品紹介。');
});

test('adult uniform cosplay does not trigger school-age review', () => {
  for (const id of ['ABF-398', 'ABF-382']) {
    const page = parseSavedPage(saved(id, '找到', 'ジャンル: 女教師 コスプレ 制服\n').replace('作品紹介。', '成人に制服のコスプレをさせています。出演者は全て19歳以上の成人です。'));
    const {facts, review} = mapPage(id, page);
    assert.equal(review, false);
    assert.ok(facts.synopsis);
  }
});

test('imported ABF-398 official synopsis remains publishable and complete', () => {
  const record = JSON.parse(readFileSync(new URL('../data/official-facts-extra/ABF-398.json', import.meta.url), 'utf8'));
  const official = record.facts.synopsis[0];
  assert.match(official.value, /成人に制服のコスプレ/u);
  assert.match(official.value, /出演者は全て19歳以上の成人/u);
  assert.doesNotMatch(official.value, /期間限定/u);
  assert.equal(official.source_grade, 'A');
  assert.equal(official.source_url, 'https://www.mgstage.com/product/product_detail/ABF-398/');
  const page = parseSavedPage(`${saved('ABF-398')}\n${official.value}`);
  assert.equal(mapPage('ABF-398', page).review, false);
  assert.deepEqual(record.facts.editions.flatMap(({value}) => Array.isArray(value) ? value : [value]).map(({edition}) => edition), ['dvd', 'streaming']);
});

test('only explicit school-age or under-18 text triggers review', () => {
  for (const wording of ['中学生', '未滿18']) {
    const {facts, review} = mapPage('ABF-382', parseSavedPage(saved('ABF-382').replace('作品紹介。', wording)));
    assert.equal(review, true);
    for (const field of ['title_ja', 'synopsis', 'tags']) assert.equal(facts[field], undefined);
  }
});

test('same existing value is not duplicated, including a streaming edition inside an array', () => {
  const incoming = {label: [{value: 'same'}], editions: [{value: {edition: 'streaming', date: '2026-09-03', minutes: 100}}]};
  const merged = mergeFacts({label: [{value: 'same'}], editions: [{value: [{edition: 'dvd', date: '2026-09-18'}, {edition: 'streaming', date: '2026-09-03', minutes: 100}]}]}, incoming);
  assert.deepEqual(merged.added, []);
});
