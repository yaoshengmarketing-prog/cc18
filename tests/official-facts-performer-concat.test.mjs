import assert from 'node:assert/strict';
import test from 'node:test';
import {readdir, readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {dropConcatenatedPerformerNames, mergePerformerNames} from '../src/lib/official-facts-policy.mjs';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

test('把兩位演員連成一個名字的項目會被丟掉，正常名字不動', () => {
  assert.deepEqual(dropConcatenatedPerformerNames(['要 結愛 相沢 澪', '要結愛', '相沢澪']), ['要結愛', '相沢澪']);
  assert.deepEqual(dropConcatenatedPerformerNames(['要結愛', '相沢澪']), ['要結愛', '相沢澪']);
  assert.deepEqual(dropConcatenatedPerformerNames(['Rio Smith']), ['Rio Smith']);
});

test('DLDSS-590 的半形與全形斜線合併署名會被移除', () => {
  const cast = ['石田紗季', '宮上唯依花'];
  for (const signature of ['石田紗季/宮上唯依花', '石田紗季 ／ 宮上唯依花']) {
    assert.deepEqual(dropConcatenatedPerformerNames([signature, ...cast, '第三位演員']), [...cast, '第三位演員']);
    assert.deepEqual(mergePerformerNames([signature], cast), cast);
  }
});

test('斜線分段沒有全部獨立列出時，保留原藝名', () => {
  const names = ['Rio/Smith', 'Rio', 'Smithson', 'Rio//Smithson'];
  assert.deepEqual(dropConcatenatedPerformerNames(names), names);
});

test('official-facts 的 performers_ja 不得有「兩位演員連在一起」的項目', async () => {
  const dir = path.join(ROOT, 'data/official-facts');
  const bad = [];
  for (const file of (await readdir(dir)).filter((f) => f.endsWith('.json'))) {
    const facts = JSON.parse(await readFile(path.join(dir, file), 'utf8'));
    const names = Array.isArray(facts.performers_ja) ? facts.performers_ja : [];
    if (dropConcatenatedPerformerNames(names).length !== names.length) bad.push(file.replace(/\.json$/, ''));
  }
  assert.deepEqual(bad, []);
});
