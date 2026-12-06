import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {geminiCandidates, importSecondOpinion, mergeSecondOpinion, parseGeminiRows, valuesAgree} from '../scripts/data/merge-second-opinion.mjs';

const gpt = '## **題 1｜花子（1）**\n| 題號 | 答案 | 來源網址 | 一致家數 |\n| --- | --- | --- | --- |\n| 1-台灣市場中文主名 | 花子 | https://example.com/x（B） | 1 |\n';
const gem = (rows) => rows.map((row) => row.join('\t')).join('\n');
const wiki = 'https://ja.wikipedia.org/wiki/Hanako';
const entry = (value, grade = 'C', extra = {}) => ({
  value, source_url: 'https://example.com/a', verified_at: '2026-12-07', source_grade: grade, ...(grade === 'A' ? {} : {attribution: '網路公開資料整理'}), ...extra,
});
const merge = (facts, rows) => mergeSecondOpinion(facts, rows.map((row) => ({row: {id: 'x', url: wiki, ...row.row}, candidates: row.candidates})), '2026-12-07');

test('Gemini rows map names to ids, rebuild blanked account links from the handle', () => {
  const text = gem([['花子', '官方 X', '@hanako_x（[suspicious link removed]）', ''], ['花子', '欄位', 'x', 'y'], ['路人', '生日', '2000-01-01', wiki]]);
  const {rows, unmapped} = parseGeminiRows(text, new Map([['花子', 'cc18-tv-actor-1']]));
  assert.equal(rows.length, 1);
  assert.deepEqual(unmapped, ['路人']);
  assert.equal(rows[0].url, 'https://x.com/hanako_x');
  assert.deepEqual(geminiCandidates(rows[0]).map((item) => [item.field, item.value]), [['official_x', '@hanako_x']]);
});

test('answers are shaped per field; not found and plain 無 are skipped, 無 with explanation keeps the explanation', () => {
  const c = (field, answer) => geminiCandidates({field, answer});
  assert.deepEqual(c('official_x', '找不到'), []);
  assert.deepEqual(c('exclusive_studio', '無'), []);
  assert.equal(c('exclusive_studio', '無（2024年曾為 S1 專屬，2025年起企劃單體）')[0].value, '目前無專屬片商：2024年曾為 S1 專屬，2025年起企劃單體');
  const ja = c('name_ja', '波多野結衣（はたの ゆい / Hatano Yui）');
  assert.deepEqual(ja.map((item) => [item.field, item.value]), [['name_ja', '波多野結衣'], ['name_romaji', 'Hatano Yui']]);
  const height = c('height_cm', '156 cm（另有資料 157 cm）')[0];
  assert.equal(height.value, 156);
  assert.equal(c('birth_date', '官方未公開').length, 0);
  assert.equal(c('debut', '2008年6月3日')[0].value, '2008-06-03');
  assert.match(c('debut_work', '《ZERO 07》（番號：ZERO-07）')[0].value, /^ZERO-07，ZERO 07$/);
});

test('comparators treat spelling, handles, dates and codes loosely but heights strictly', () => {
  assert.ok(valuesAgree('official_x', '@Hanako_X', 'https://x.com/hanako_x'));
  assert.ok(valuesAgree('debut', '2008-06', '2008-06-03'));
  assert.ok(!valuesAgree('debut', '2008-06', '2009-06'));
  assert.ok(valuesAgree('debut_work', 'IPX-589，Title', 'IPX589 another title'));
  assert.ok(!valuesAgree('height_cm', 156, 157));
  assert.ok(valuesAgree('status', '現役活動中', '活動中'));
  assert.ok(!valuesAgree('status', '已引退', '現役活動中'));
});

test('agreement adds the second source and counts two sources; an A value is never replaced', () => {
  const facts = {birth_date: [entry('2000-02-19', 'C')], agency: [entry('ARMプロモーション', 'A', {source_url: 'https://official.example/a'})]};
  const {facts: out, stats} = merge(facts, [
    {row: {field: 'birth_date'}, candidates: [{field: 'birth_date', value: '2000-02-19', note: '', variants: []}]},
    {row: {field: 'agency'}, candidates: [{field: 'agency', value: 'Some Other Agency', note: '', variants: []}]},
  ]);
  assert.equal(out.birth_date[0].agreement_count, 2);
  assert.equal(out.birth_date[0].also_sources[0].source_url, wiki);
  assert.equal(out.agency[0].value, 'ARMプロモーション');
  assert.equal(out.agency[0].variants[0].value, 'Some Other Agency');
  assert.equal(out.agency[0].variants[0].label, '又譯／另有說法');
  assert.deepEqual([stats.agree, stats.conflict, stats.added], [1, 1, 0]);
});

test('a strictly better grade becomes the main value and the old one moves to variants; ties keep the first answer', () => {
  const promote = merge({debut: [entry('2020-02', 'C')]}, [{row: {url: 'https://faleno.jp/top/works/x/'}, candidates: [{field: 'debut', value: '2020-03-12', note: '', variants: []}]}]);
  assert.equal(promote.facts.debut[0].value, '2020-03-12');
  assert.equal(promote.facts.debut[0].source_grade, 'A');
  assert.equal(promote.facts.debut[0].variants[0].value, '2020-02');
  const tie = merge({status: [entry('已引退', 'C')]}, [{row: {}, candidates: [{field: 'status', value: '現役活動中', note: '', variants: []}]}]);
  assert.equal(tie.facts.status[0].value, '已引退');
  assert.equal(tie.facts.status[0].variants[0].value, '現役活動中');
});

test('new facts are added with source and grade; second run changes nothing', () => {
  const root = mkdtempSync(join(tmpdir(), 'second-opinion-'));
  mkdirSync(join(root, 'data/performer-profiles-extra'), {recursive: true});
  const text = gem([['花子', '日文藝名', '花子（はなこ / Hanako Sample）', wiki], ['花子', '官方 X', '找不到', wiki]]);
  const first = importSecondOpinion({geminiText: text, gptMarkdown: gpt, root, verifiedAt: '2026-12-07'});
  assert.equal(first.totals.added, 2);
  assert.equal(first.totals.not_found, 1);
  const saved = JSON.parse(readFileSync(join(root, 'data/performer-profiles-extra/cc18-tv-actor-1.json'), 'utf8'));
  assert.equal(saved.facts.name_romaji[0].value, 'Hanako Sample');
  assert.equal(saved.facts.name_ja[0].source_grade, 'C');
  assert.equal(saved.facts.name_ja[0].verified_at, '2026-12-07');
  const again = importSecondOpinion({geminiText: text, gptMarkdown: gpt, root, verifiedAt: '2026-12-07'});
  assert.equal(again.totals.written, 0);
  assert.equal(again.totals.unchanged, 2);
});
