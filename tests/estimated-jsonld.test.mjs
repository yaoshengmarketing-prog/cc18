import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdir, mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

const script = fileURLToPath(new URL('../scripts/validate-estimated-jsonld-postbuild.mjs', import.meta.url));

async function validateHtml(t, html) {
  const dist = await mkdtemp(join(tmpdir(), 'cc18-estimated-jsonld-'));
  t.after(() => rm(dist, {recursive: true, force: true}));
  await mkdir(join(dist, 'people'));
  await writeFile(join(dist, 'people', 'index.html'), html);
  const result = spawnSync(process.execPath, [script, dist], {encoding: 'utf8'});
  assert.ifError(result.error);
  return result;
}

test('rejects estimated values and identifies the HTML path and script block', async (t) => {
  const result = await validateHtml(t, `
    <script type="application/ld+json">{"@type":"WebPage"}</script>
    <script type="application/ld+json">{"height":"約 160 公分（推估）"}</script>
  `);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /people[\\/]index\.html \(JSON-LD #2\)/u);
  assert.match(result.stderr, /約 160 公分（推估）/u);
});

test('allows estimates in visible text and ignores other script types', async (t) => {
  const result = await validateHtml(t, `
    <p>約 160 公分（推估）</p>
    <script type="application/json">{"height":"約 160 公分（推估）"}</script>
    <script type="application/ld+json">{"@type":"Person","name":"Example"}</script>
  `);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /1 JSON-LD block\(s\), 0 violations/u);
});

test('rejects Unicode-escaped estimates nested in a Person inside an array', async (t) => {
  const result = await validateHtml(t, String.raw`
    <script type="application/ld+json">
      [{"@type":"Person","height":{"value":"160 cm (\u63a8\u4f30)"}}]
    </script>
  `);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /JSON-LD contains "推估"/u);
  assert.match(result.stderr, /\\u63a8\\u4f30/u);
});

test('rejects an estimate marker in raw JSON-LD outside string values', async (t) => {
  const result = await validateHtml(t, '<script type="application/ld+json">{"推估":160}</script>');
  assert.equal(result.status, 1);
  assert.match(result.stderr, /\{"推估":160\}/u);
});

test('reports malformed JSON-LD and continues scanning later blocks', async (t) => {
  const result = await validateHtml(t, `
    <script type="application/ld+json">{"@type":}</script>
    <script type="application/ld+json">{"height":"160 公分（推估）"}</script>
  `);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /people[\\/]index\.html \(JSON-LD #1\): Invalid JSON-LD/u);
  assert.match(result.stderr, /\{"@type":\}/u);
  assert.match(result.stderr, /people[\\/]index\.html \(JSON-LD #2\): JSON-LD contains/u);
});
