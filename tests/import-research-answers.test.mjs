import assert from 'node:assert/strict';
import {mkdirSync, mkdtempSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {PUBLIC_WEB_ATTRIBUTION, VARIANT_LABEL} from '../scripts/data/data-completeness-model.mjs';
import {removeTempTree} from '../scripts/lib/remove-temp-tree.mjs';
import {
  cleanUrl, importPerformerAnswers, isNotFound, mergeFacts, parseAnswerCell, parseDateHead, parseResearchAnswers, parseSources,
  rowsToIncomingFacts, sameValue, shapeValue,
} from '../scripts/data/import-research-answers.mjs';

const fixture = `# **CC18 深挖批次**

## **題 1｜測試女優（189）**

| 題號 | 答案 | 來源網址 | 一致家數 |
| --- | --- | --- | --- |
| 1-羅馬拼音 | Hatano Yui；又寫 Yui Hatano | https\\://www\\.t-powers.co.jp/talent/hatano/?utm_source=chatgpt.com（A）；https\\://example.com/c?utm_source=chatgpt.com（C） | 2 |
| 1-官方中文主名 | 找不到 | 無 | 無 |
| 1-臀圍 | 103 cm；另有舊資料記載 85 cm | https\\://www\\.t-powers.co.jp/talent/hatano/?utm_source=chatgpt.com（A）；https\\://friday.example.com/old（C，舊值） | 1 |
| 1-台灣市場中文主名 | 波多野結衣 | example.com.tw（B） | 1 |
`;

test('cleans escaped urls, tracking parameters and domain-only sources', () => {
  assert.equal(cleanUrl('https\\://www\\.t-powers.co.jp/talent/x/?utm_source=chatgpt.com'), 'https://www.t-powers.co.jp/talent/x/');
  assert.equal(cleanUrl('example.com.tw'), 'https://example.com.tw');
  assert.deepEqual(parseSources('https\\://a.example/x（A）；https\\://b.example/y（C，舊值）'), [
    {url: 'https://a.example/x', grade: 'A', note: ''},
    {url: 'https://b.example/y', grade: 'C', note: '舊值'},
  ]);
  assert.equal(isNotFound('找不到'), true);
  assert.equal(sameValue('波多野 結衣', '波多野結衣'), true);
  assert.equal(sameValue('103 cm', 103), true);
});

test('parses a research table and skips 找不到 rows', () => {
  const [question] = parseResearchAnswers(fixture);
  assert.equal(question.id, 'cc18-tv-actor-189');
  assert.equal(question.rows.length, 4);
  assert.equal(question.rows.filter((row) => row.label === '官方中文主名')[0].answer, '找不到');
});

test('keeps existing A values and stores conflicting research as variants', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'cc18-import-answers-'));
  try {
    const path = join(dir, 'data/performer-profiles-extra/cc18-tv-actor-189.json');
    mkdirSync(dirname(path), {recursive: true});
    writeFileSync(path, `${JSON.stringify({
      schema_version: 1,
      id: 'cc18-tv-actor-189',
      facts: {
        name_romaji: [{value: 'KAEDE FUA', source_url: 'https://www.t-powers.co.jp/talent/hatano/', verified_at: '2026-12-06', source_grade: 'A'}],
      },
    }, null, 2)}\n`);
    const result = importPerformerAnswers({markdown: fixture, root: dir, verifiedAt: '2026-12-07'});
    const record = JSON.parse(readFileSync(path, 'utf8'));
    assert.equal(record.facts.name_romaji[0].value, 'KAEDE FUA');
    assert.equal(record.facts.name_romaji[0].variants[0].value, 'Hatano Yui');
    assert.equal(record.facts.name_romaji[0].variants[0].label, VARIANT_LABEL);
    assert.equal(record.facts.hip_cm[0].value, 103);
    assert.equal(record.facts.hip_cm[0].source_grade, 'A');
    assert.equal(record.facts.hip_cm[0].variants[0].value, 85);
    assert.equal(record.facts.name_tw_market[0].attribution, PUBLIC_WEB_ATTRIBUTION);
    assert.equal(record.facts.name_tw_market[0].source_url, 'https://example.com.tw');
    assert.equal(record.facts.name_official_zh, undefined);
    assert.equal(result.totals.preserved_a > 0, true);
    const again = mergeFacts(record.facts, record.facts);
    assert.equal(again.summary.added.A + again.summary.added.B + again.summary.added.C + again.summary.added.D, 0);
  } finally {
    await removeTempTree(dir);
  }
});

test('downgrades publisher-marked A measurements that are not agency sources', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'cc18-import-answers-downgrade-'));
  try {
    const markdown = `# x

## **題 11｜神宮寺奈緒（21764）**

| 題號 | 答案 | 來源網址 | 一致家數 |
| --- | --- | --- | --- |
| 11-胸圍 | 86 cm | https\\://wpb.shueisha.co.jp/gravure/20260614-131611/?utm_source=chatgpt.com（A） | 1 |
`;
    const result = importPerformerAnswers({markdown, root: dir, verifiedAt: '2026-12-07'});
    const record = JSON.parse(readFileSync(join(dir, 'data/performer-profiles-extra/cc18-tv-actor-21764.json'), 'utf8'));
    assert.equal(record.facts.bust_cm[0].value, 86);
    assert.equal(record.facts.bust_cm[0].source_grade, 'B');
    assert.equal(record.facts.bust_cm[0].attribution, PUBLIC_WEB_ATTRIBUTION);
    assert.equal(record.facts.bust_cm[0].source_url, 'https://wpb.shueisha.co.jp/gravure/20260614-131611/');
    assert.equal(result.totals.added.B, 1);
    assert.equal(result.totals.added.A, 0);
  } finally {
    await removeTempTree(dir);
  }
});

const markdownBatch = `## **題 1｜測試甲（11）**

| 題號 | 答案 | 來源網址 | 一致家數 |
| --- | --- | --- | --- |
| 1-日文藝名 | 測試すみれ（A、C） | [https://agency.example/a](https://agency.example/a?utm_source=chatgpt.com) ; [https://zh.wikipedia.org/wiki/X](https://zh.wikipedia.org/wiki/X?utm_source=chatgpt.com) | 2 |
| 1-台灣市場中文主名 | 倉本堇；又譯：倉本菫（B、C） | [https://jkface.net/e/1](https://jkface.net/e/1?utm_source=chatgpt.com) ; [https://pinkav.tw/a](https://pinkav.tw/a) | 1 |
| 1-羅馬拼音 | Yuna Hinata；姓氏在前為 Hinata Yuna（A） | [https://t-powers.co.jp/p](https://t-powers.co.jp/p) | 1 |
| 1-出道日 | 2024-06-11（商品發售）；2024-06-07（先行配信）（C） | [https://example.com/d](https://example.com/d) | 1 |
| 1-生日 | 11-30，出生年份找不到（A） | [https://t-powers.co.jp/p](https://t-powers.co.jp/p) | 1 |
| 1-專屬片商 | 歷史專屬：MOODYZ；現行契約找不到 | [https://news.example/m](https://news.example/m)（B） | 1 |
| 1-別名 | 本名山田花子 | [https://news.example/m](https://news.example/m)（B） | 1 |
| 1-出道作 | MOODYZ 新人出道作品（D） | [https://example.com/w](https://example.com/w) | 1 |
| 1-身高 | 163 cm | [https://www.t-powers.co.jp/talent/x](https://www.t-powers.co.jp/talent/x)（S） | 1 |
`;

const tabBatch = [
  '題 1｜測試乙（22）',
  '題號\t答案\t來源網址\t一致家數',
  "1-官方 X\t'@naminami_act（公開職業帳號，C級轉載證據）\thttps://www.sotwe.com/info_actent；https://japhub.com/?c=1  Sotwe+1\t2",
  '1-胸圍\t93 cm／G罩杯（A級）\thttps://actenter.com/talent-list/nami-nami/  AV女優プロダクションACT\t1',
  '1-活動狀態\t現役（A級，事務所仍有活動公告）\thttps://www.t-powers.co.jp/talent/小野坂-ゆいか/  t-powers.co.jp\t1',
].join('\n');

test('reads markdown links, multi-grade markers and paren-aware variants', () => {
  const [question] = parseResearchAnswers(markdownBatch);
  const stats = {not_found: 0, no_source: 0, private_blocked: 0, minor_blocked: 0};
  const facts = rowsToIncomingFacts(question, '2026-12-07', stats);
  assert.equal(facts.name_ja[0].source_grade, 'A');
  assert.equal(facts.name_ja[0].source_url, 'https://agency.example/a');
  assert.equal(facts.name_ja[0].agreement_count, 2);
  assert.equal(facts.name_tw_market[0].value, '倉本堇');
  assert.equal(facts.name_tw_market[0].source_grade, 'B');
  assert.equal(facts.name_tw_market[0].variants.length, 1);
  assert.equal(facts.name_tw_market[0].variants[0].value, '倉本菫');
  assert.equal(facts.name_romaji[0].value, 'Yuna Hinata');
  assert.match(facts.name_romaji[0].note, /姓氏在前/);
  assert.equal(facts.debut[0].value, '2024-06-11');
  assert.equal(facts.debut[0].source_grade, 'C');
  assert.equal(facts.debut[0].attribution, PUBLIC_WEB_ATTRIBUTION);
  assert.equal(facts.birth_date[0].value, '11月30日');
  assert.equal(facts.exclusive_studio[0].value, '歷史專屬：MOODYZ');
  assert.equal(facts.aliases, undefined);
  assert.equal(facts.debut_work, undefined);
  assert.equal(facts.height_cm, undefined);
  assert.equal(stats.private_blocked, 1);
});

test('reads tab separated answers with site-name suffixes and note-only parentheses', () => {
  const [question] = parseResearchAnswers(tabBatch);
  assert.equal(question.id, 'cc18-tv-actor-22');
  const facts = rowsToIncomingFacts(question, '2026-12-07');
  assert.equal(facts.official_x[0].value, '@naminami_act');
  assert.equal(facts.official_x[0].source_grade, 'C');
  assert.equal(facts.official_x[0].source_url, 'https://www.sotwe.com/info_actent');
  assert.equal(facts.bust_cm[0].value, 93);
  assert.equal(facts.bust_cm[0].note, 'G罩杯');
  assert.equal(facts.bust_cm[0].source_grade, 'A');
  assert.equal(facts.status[0].value, '現役');
  assert.equal(facts.status[0].source_grade, 'A');
  assert.match(facts.status[0].source_url, /t-powers\.co\.jp/);
});

test('caps a non-official host labelled A and shapes dates', () => {
  const rows = [{number: 1, label: '出道日', answer: '2018-02-08（A）', sources: 'https://zh.wikipedia.org/wiki/X（A）', agreement: '1'}];
  const facts = rowsToIncomingFacts({rows}, '2026-12-07');
  assert.equal(facts.debut[0].source_grade, 'C');
  assert.equal(facts.debut[0].attribution, PUBLIC_WEB_ATTRIBUTION);
  assert.deepEqual(parseDateHead('2008 年 6 月，確切日期未確認'), {value: '2008-06', rest: '確切日期未確認'});
  assert.equal(shapeValue('height_cm', '約 160 cm').value, 160);
  assert.equal(parseAnswerCell('找不到'), null);
  assert.equal(parseAnswerCell('現任專屬找不到'), null);
});
