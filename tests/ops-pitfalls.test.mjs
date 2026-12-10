import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

test('作品試改踩坑紀錄連到單一名單與輸出迴歸測試', async () => {
  const text = await readFile(path.join(ROOT, 'docs/ops/pitfalls.md'), 'utf8');
  const entry = text.match(/^### 56\. [\s\S]*?(?=^#{2,3} )/m)?.[0] ?? '';
  for (const label of ['發生什麼', '根本原因', '現在怎麼擋', '還缺什麼']) assert.ok(entry.includes(label));
  assert.ok(entry.includes('data/experiments/layout-pilot-20261210.json'));
  assert.ok(entry.includes('tests/layout-pilot.test.mjs'));
});

test('Canary 測試暫存儲存庫包含真正的草稿預檢', async () => {
  const [text, fixture] = await Promise.all([
    readFile(path.join(ROOT, 'docs/ops/pitfalls.md'), 'utf8'),
    readFile(path.join(ROOT, 'tests/canary-isolation.test.mjs'), 'utf8'),
  ]);
  assert.match(text, /^### 57\. .*草稿預檢/m);
  assert.match(fixture, /scripts\/canary\/saved-draft-preflight\.mjs/);
});

test('踩坑 58 記錄新版面功能與原有區塊隱藏條件分開', async () => {
  const text = await readFile(path.join(ROOT, 'docs/ops/pitfalls.md'), 'utf8');
  const entry = text.split(/^### 58\. /m)[1]?.split(/^## /m)[0] ?? '';
  for (const label of ['發生什麼', '根本原因', '現在怎麼擋', '還缺什麼']) {
    assert.ok(entry.includes(`**${label}：**`), label);
  }
  for (const detail of ['PR #350', 'DOKS-690', 'WA-597', '日文原題', '隱藏條件只看原有 v0.3 名單', 'tests/layout-pilot.test.mjs']) {
    assert.ok(entry.includes(detail), detail);
  }
});

test('AGENTS.md 開工必讀指向踩坑紀錄', async () => {
  const agents = await readFile(path.join(ROOT, 'AGENTS.md'), 'utf8');
  assert.match(agents, /docs\/ops\/pitfalls\.md/);
  assert.match(agents, /開工前必讀/);
});

test('AGENTS.md 交付前必讀要求逐項自查並回報', async () => {
  const [agents, checklist] = await Promise.all([
    readFile(path.join(ROOT, 'AGENTS.md'), 'utf8'),
    readFile(path.join(ROOT, 'docs/ops/review-checklist.md'), 'utf8'),
  ]);
  const requiredReading = agents.split('## 交付前必讀')[1]?.split(/^## /m)[0] ?? '';
  assert.match(requiredReading, /docs\/ops\/review-checklist\.md.*必須逐項自查.*回報/);
  for (const section of ['讀 3 遍', '反向檢查', '手機', '桌機', '上線後', '無出處', '390', '1200', 'gpt-6.2-sol', 'gpt-6.1-sol', '正式站']) {
    assert.ok(checklist.includes(section), section);
  }
});

test('踩坑紀錄存在且每條都有四段固定欄位', async () => {
  const text = await readFile(path.join(ROOT, 'docs/ops/pitfalls.md'), 'utf8');
  assert.match(text, /^# 踩坑紀錄/m);
  assert.match(text, /發生什麼/);
  assert.match(text, /根本原因/);
  assert.match(text, /現在怎麼擋/);
  assert.match(text, /還缺什麼/);
  const sections = [...text.matchAll(/^### \d+\. .+$/gm)];
  assert.ok(sections.length >= 10, `expected at least 10 numbered pitfalls, got ${sections.length}`);
});

test('踩坑 45 記錄官方 J● 不可當錯誤率停排程', async () => {
  const text = await readFile(path.join(ROOT, 'docs/ops/pitfalls.md'), 'utf8');
  assert.match(text, /### 45\. /);
  assert.match(text, /HMN-752/);
  assert.match(text, /skip-defer\.json/);
  assert.match(text, /official-skip-check/);
  assert.match(text, /不寫 STOP/);
});

test('踩坑 47 記錄中文片名與女優別名改由資料決定', async () => {
  const text = await readFile(path.join(ROOT, 'docs/ops/pitfalls.md'), 'utf8');
  assert.match(text, /### 47\. /);
  assert.match(text, /work-display-titles\.mjs/);
  assert.match(text, /alternateName/);
});

test('踩坑 49 記錄 OldFix 必須呼叫 repo 版 refresh 且不得覆蓋 official-facts', async () => {
  const text = await readFile(path.join(ROOT, 'docs/ops/pitfalls.md'), 'utf8');
  assert.match(text, /### 49\. /);
  assert.match(text, /assert-refresh-facts-source/);
  assert.match(text, /CC18_OLDFIX_REFRESH_WRAPPER/);
  assert.match(text, /refresh-facts-retain\.test\.mjs/);
});

test('踩坑 52 記錄題單不可再要求官方署名證據，一家來源即可當主值', async () => {
  const text = await readFile(path.join(ROOT, 'docs/ops/pitfalls.md'), 'utf8');
  assert.match(text, /### 52\. /);
  assert.match(text, /官方署名證據/);
  assert.match(text, /research-prompt-rules/);
  assert.match(text, /一家來源即可/);
});

test('踩坑 53 記錄一次一張是依序合，不是別張開著就不能合', async () => {
  const text = await readFile(path.join(ROOT, 'docs/ops/pitfalls.md'), 'utf8');
  const agents = await readFile(path.join(ROOT, 'AGENTS.md'), 'utf8');
  assert.match(text, /### 53\. /);
  assert.match(text, /一張一張依序合/);
  assert.match(text, /不是「別張 PR 開著就不能合」|不是別張開著就不能合/);
  assert.match(text, /oldfix-merge/);
  assert.match(text, /不要代為合併/);
  assert.match(agents, /一張一張依序合/);
  assert.match(agents, /不要去動、不要代為合併/);
  assert.match(agents, /oldfix-merge/);
});


test('踩坑 54 記錄資料來源連結不必 sponsored、付費連結仍要，且 CI 跑 encyclopedia:postbuild', async () => {
  const text = await readFile(path.join(ROOT, 'docs/ops/pitfalls.md'), 'utf8');
  const ci = await readFile(path.join(ROOT, '.github/workflows/ci.yml'), 'utf8');
  assert.match(text, /### 54\. /);
  assert.match(text, /outbound-link-policy/);
  assert.match(text, /經紀公司/);
  assert.match(text, /真正付費但沒 sponsored 的要擋/);
  assert.match(ci, /npm run encyclopedia:postbuild/);
  assert.match(ci, /npm run outbound-links:test/);
});

test('踩坑 55 記錄題供從 brief 進入首次發布，CI 與發布前皆擋', async () => {
  const text = await readFile(path.join(ROOT, 'docs/ops/pitfalls.md'), 'utf8');
  const ci = await readFile(path.join(ROOT, '.github/workflows/ci.yml'), 'utf8');
  const validator = await readFile(path.join(ROOT, 'scripts/validate-content.mjs'), 'utf8');
  assert.match(text, /### 55\. /);
  assert.match(text, /FWAY-107/);
  assert.match(text, /f858eb3c/);
  assert.match(text, /typo-tigong\.test\.mjs/);
  assert.match(ci, /node --test tests\/typo-tigong\.test\.mjs/);
  assert.match(validator, /INTERNAL_TIGONG_COPY/);
});

test('direct publication validates the built site and official runtime before pushing', async () => {
  const publisher = await readFile(path.join(ROOT, 'scripts/publish/process-d1-one.mjs'), 'utf8');
  const steps = [
    "scripts/astro-build.mjs",
    "scripts/validate-evidence-notice-postbuild.mjs",
    "scripts/validate-search-postbuild.mjs",
    "tests/body-runtime-alignment.test.mjs",
    "let publicationChanges",
  ];
  let previous = -1;
  for (const step of steps) {
    const position = publisher.indexOf(step);
    assert.ok(position > previous, 'missing or misordered publication check: ' + step);
    previous = position;
  }
});
