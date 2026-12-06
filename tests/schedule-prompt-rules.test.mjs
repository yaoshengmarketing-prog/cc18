import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';

const root = join(import.meta.dirname, '..');
const dir = join(root, 'docs/ops/schedule-prompts');
const required = ['hourly.txt', 'backfill.txt', 'oldfix.txt', 'editorial.txt'];
const sentence = '開工先讀 docs/ops/data-collection-rules.md，新作品與舊頁修補都要照它補欄位';

test('the four schedule prompt templates tell Codex and Claude Code to read the data-collection rules', () => {
  const names = readdirSync(dir);
  for (const name of required) {
    assert.ok(names.includes(name), 'missing template ' + name);
    const text = readFileSync(join(dir, name), 'utf8');
    assert.match(text, /docs\/ops\/data-collection-rules\.md/);
    assert.ok(text.includes(sentence), name + ' must include the required reading sentence');
  }
  const agents = readFileSync(join(root, 'AGENTS.md'), 'utf8');
  assert.match(agents, /docs\/ops\/data-collection-rules\.md/);
  assert.match(agents, /開工前必讀/);
});
