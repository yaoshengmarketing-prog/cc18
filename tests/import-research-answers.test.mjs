import assert from 'node:assert/strict';
import {mkdirSync, mkdtempSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {PUBLIC_WEB_ATTRIBUTION, VARIANT_LABEL} from '../scripts/data/data-completeness-model.mjs';
import {removeTempTree} from '../scripts/lib/remove-temp-tree.mjs';
import {
  cleanUrl, importPerformerAnswers, isNotFound, mergeFacts, parseResearchAnswers, parseSources, sameValue,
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
