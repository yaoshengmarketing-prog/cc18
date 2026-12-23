import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {join, relative, resolve} from 'node:path';
import test from 'node:test';
import searchIndex from '../data/search-index-v1.json' with {type: 'json'};
import pending from '../data/localization/performer-title-name-pending.json' with {type: 'json'};
import experiment from '../data/experiments/exp-28pages-20261213.json' with {type: 'json'};
import {batchThreeProtectedPaths} from '../src/lib/batch-three-protection.mjs';
import {loadPerformerCatalog} from '../src/lib/performer-catalog.mjs';
import {load} from 'cheerio';

const beforeDir = resolve(process.env.BATCH6_BEFORE_DIST);
const afterDir = resolve(import.meta.dirname, '../dist');
const baseline = JSON.parse(readFileSync(process.env.BATCH6_PROTECTED_BASELINE, 'utf8'));
const {performers} = await loadPerformerCatalog();
const pendingIds = new Set(pending.stable_actor_ids);
const originalNames = new Map(searchIndex.performers.map(({stable_actor_id, names}) => [stable_actor_id, names?.name_ja?.value]));
const pages = new Map(performers.map((performer) => [performer.href.slice(1) + 'index.html', performer]));
const experimentPaths = [
  ...Object.keys(experiment.workTitles).map((code) => '/works/' + code.toLowerCase() + '/'),
  ...experiment.actresses.map((id) => '/actresses/' + id + '/'),
  ...Object.keys(experiment.controls),
];
const titleSuffix = (performer) => performer.encyclopedia ? '作品年表與人物資料｜JAV 影格' : '作品與人物資料｜JAV 影格';
const compact = (name) => (name ?? '').replace(/\s/gu, '');
const read = (dir, path) => readFileSync(join(dir, path));
const sha = (dir, route) => createHash('sha256').update(read(dir, route.slice(1) + 'index.html')).digest('hex');
const filesUnder = (dir) => readdirSync(dir, {recursive: true, withFileTypes: true})
  .filter((entry) => entry.isFile())
  .map((entry) => relative(dir, join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
  .sort();
const noindex = ($) => /(?:^|,)\s*noindex(?:,|$)/iu.test($('meta[name="robots"]').attr('content') ?? '');
const titles = ($) => [ $('title').text(), $('h1').text(), $('meta[property="og:title"]').attr('content') ];
const maskTitles = (html) => html
  .replace(/(<title>)[^<]*(<\/title>)/u, '$1$2')
  .replace(/(<meta property="og:title" content=")[^"]*(">)/u, '$1$2')
  .replace(/(<h1\b[^>]*>)[^<]*(<\/h1>)/u, '$1$2');

const protectedHashes = Object.entries(baseline).map(([route, expected]) => ({
  route, expected, before: sha(beforeDir, route), after: sha(afterDir, route),
}));
const summary = {categories: {A: [], B: [], A0: [], C: [], protected: [], noindex: []}, protectedHashes, experimentPaths};
test('建置產物逐檔比對，符合規則的女優頁只改 title、H1 與 og:title', () => {
  const beforeFiles = filesUnder(beforeDir);
  const afterFiles = filesUnder(afterDir);
  assert.deepEqual(afterFiles, beforeFiles, 'dist file set');
  summary.fileCount = afterFiles.length;
  summary.htmlCount = afterFiles.filter((path) => path.endsWith('.html')).length;
  for (const file of beforeFiles) {
    const before = read(beforeDir, file);
    const after = read(afterDir, file);
    const performer = pages.get(file);
    if (!performer) {
      assert.ok(before.equals(after), file + ' changed outside actress profile');
      continue;
    }
    const oldPage = load(before.toString('utf8'));
    const newPage = load(after.toString('utf8'));
    assert.equal(noindex(newPage), noindex(oldPage), file + ' robots');
    const oldTitles = titles(oldPage);
    const newTitles = titles(newPage);
    const primary = performer.primary_display_name;
    const original = compact(originalNames.get(performer.stable_performer_id));
    const chinese = /^[\p{Script=Han}々]+$/u.test(compact(primary));
    let category;
    if (noindex(oldPage)) category = 'noindex';
    else if (batchThreeProtectedPaths.has(performer.href)) category = 'protected';
    else if (!chinese || pendingIds.has(performer.stable_performer_id)) category = 'C';
    else if (!original) category = 'A0';
    else category = original === compact(primary) ? 'B' : 'A';
    summary.categories[category].push({route: performer.href, before: oldTitles, after: newTitles});
    if (category === 'A') {
      const heading = primary + '（' + original + '）';
      const title = heading + titleSuffix(performer);
      assert.deepEqual(newTitles, [title, heading, title], file + ' bilingual title');
      assert.equal(maskTitles(after.toString('utf8')), maskTitles(before.toString('utf8')), file + ' non-title HTML');
    } else {
      assert.ok(before.equals(after), file + ' frozen HTML');
      if (category === 'B' || category === 'A0') {
        assert.deepEqual(newTitles, [primary + titleSuffix(performer), primary, primary + titleSuffix(performer)], file);
      }
    }
  }
  assert.deepEqual(new Set(Object.keys(baseline)), batchThreeProtectedPaths, 'protected route sets');
  if (process.env.BATCH6_AUDIT_JSON) writeFileSync(process.env.BATCH6_AUDIT_JSON, JSON.stringify(summary, null, 2) + '\n');
});

test('保護基線和 28 頁實驗相對改動前的建置完全一致', () => {
  assert.deepEqual(protectedHashes.filter(({before, after}) => before !== after), []);
  assert.deepEqual(experimentPaths.filter((route) => sha(beforeDir, route) !== sha(afterDir, route)), []);
});

test('符合 12/19 歷史保護基線的 SHA-256', () => {
  const mismatches = protectedHashes.filter(({after, expected}) => after !== expected);
  assert.equal(mismatches.length, 0, mismatches.map(({route, before, after}) =>
    route + (before === after ? '（改動前已不同，前後 SHA 相同）' : '（本次 SHA 改變）')).join('\n'));
});
