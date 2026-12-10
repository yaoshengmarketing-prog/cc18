import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const root = join(import.meta.dirname, '..');
const standingRulesPath = 'docs/ops/standing-rules.md';

test('the standing rules record the December 10 decisions and the finalized estimates policy', () => {
  const rules = readFileSync(join(root, standingRulesPath), 'utf8');
  const requiredPhrases = [
    '全部作廢',
    '只用 GPT',
    '深入研究',
    '（推估）',
    'JSON-LD',
    '推估的年紀一定是成年',
    '約 160 公分（推估）',
    'docs/ops/estimated-numbers.md',
    '番號｜中文片名',
    '校園風格',
  ];
  for (const phrase of requiredPhrases) {
    assert.ok(rules.includes(phrase), `${standingRulesPath} must include ${phrase}`);
  }
});

test('the policy documents omit the superseded pending estimates language', () => {
  const paths = [
    standingRulesPath,
    'docs/ops/data-collection-rules.md',
    'docs/ops/estimated-numbers.md',
    'seo/CONTENT-RULES.md',
  ];
  const supersededPhrases = ['選項甲', '選項乙', '尚未選定', '選定前', '待站主選定'];
  for (const path of paths) {
    const rules = readFileSync(join(root, path), 'utf8');
    for (const phrase of supersededPhrases) {
      assert.ok(!rules.includes(phrase), `${path} must omit ${phrase}`);
    }
  }
});

test('the data-collection rules omit the superseded research instructions', () => {
  const path = 'docs/ops/data-collection-rules.md';
  const rules = readFileSync(join(root, path), 'utf8');
  const supersededPhrases = [
    '不要用 Deep Research 模式',
    'Gemini（第二意見）',
    'GPT 沒有而 Gemini 有的，可以直接補進去',
  ];
  for (const phrase of supersededPhrases) {
    assert.ok(!rules.includes(phrase), `${path} must omit ${phrase}`);
  }
});

test('AGENTS and the four schedule prompts point to the standing rules', () => {
  const schedulePrompts = ['hourly', 'backfill', 'oldfix', 'editorial']
    .map((name) => `docs/ops/schedule-prompts/${name}.txt`);
  for (const path of ['AGENTS.md', ...schedulePrompts]) {
    const text = readFileSync(join(root, path), 'utf8');
    assert.ok(text.includes(standingRulesPath), `${path} must reference ${standingRulesPath}`);
  }
});

test('the estimated-numbers log exists with only the table header', () => {
  const log = readFileSync(join(root, 'docs/ops/estimated-numbers.md'), 'utf8');
  const tableRows = log.split(/\r?\n/).filter((line) => line.trimStart().startsWith('|'));
  assert.deepEqual(tableRows, [
    '| 女優 | 頁面 | 欄位 | 推估值（含標示） | 推估依據 | 記錄日 | 之後找到的來源 | 替換日 |',
    '| --- | --- | --- | --- | --- | --- | --- | --- |',
  ]);
});
