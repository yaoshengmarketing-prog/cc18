import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {load} from 'cheerio';
import {loadPerformerCatalog} from '../src/lib/performer-catalog.mjs';

const {performers} = await loadPerformerCatalog();
for (const performer of performers) {
  const name = performer.encyclopedia?.identity?.name_ja || performer.name_ja || performer.profile?.name_ja;
  if (!name) continue;
  const html = await readFile('dist' + performer.href + 'index.html','utf8');
  const $ = load(html);
  assert.equal($('[data-original-performer-name]').text().trim(),name,performer.href);
}
console.log('Performer Japanese names verified against the catalog');
