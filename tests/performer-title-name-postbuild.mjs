import assert from 'node:assert/strict';
import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {join, relative, resolve} from 'node:path';
import test from 'node:test';
import {load} from 'cheerio';
import experiment from '../data/experiments/exp-28pages-20261213.json' with {type: 'json'};
import {batchThreeProtectedPaths} from '../src/lib/batch-three-protection.mjs';
import {checkProtectedPages, countHan, hasNoindex, protectedPageSnapshot, renderedTitles} from '../scripts/check-batch-three-protection.mjs';

const beforeDir = resolve(process.env.BATCH8_BEFORE_DIST ?? '');
const afterDir = resolve(import.meta.dirname, '../dist');
const experimentPaths = [
  ...Object.keys(experiment.workTitles).map((code) => '/works/' + code.toLowerCase() + '/'),
  ...experiment.actresses.map((id) => '/actresses/' + id + '/'),
  ...Object.keys(experiment.controls),
];
const htmlFiles = (dir) => readdirSync(dir, {recursive: true, withFileTypes: true})
  .filter((entry) => entry.isFile() && entry.name.endsWith('.html'))
  .map((entry) => relative(dir, join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
  .sort();
const jsonLd = ($) => $('script[type="application/ld+json"]').toArray().map((node) => $(node).text());

test('全部已建置頁面保留，無新增 noindex，作品正文、JSON-LD 及演員標題保留', () => {
  assert.ok(process.env.BATCH8_BEFORE_DIST, 'Set BATCH8_BEFORE_DIST to an origin/main build.');
  const beforeFiles = htmlFiles(beforeDir);
  const afterFiles = htmlFiles(afterDir);
  assert.ok(beforeFiles.length > 0);
  assert.deepEqual(afterFiles, beforeFiles, 'HTML page set');
  const summary = {
    htmlCount: afterFiles.length, changedPages: 0, workPages: 0, workTitleChanges: {title: 0, ogTitle: 0, h1: 0},
    noindexBefore: 0, noindexAfter: 0, examples: {},
  };
  for (const file of beforeFiles) {
    const before = readFileSync(join(beforeDir, file));
    const after = readFileSync(join(afterDir, file));
    if (!before.equals(after)) summary.changedPages++;
    const oldPage = load(before.toString('utf8'));
    const newPage = load(after.toString('utf8'));
    const wasNoindex = hasNoindex(oldPage);
    const isNoindex = hasNoindex(newPage);
    summary.noindexBefore += Number(wasNoindex);
    summary.noindexAfter += Number(isNoindex);
    assert.ok(wasNoindex || !isNoindex, file + ' newly noindex');
    assert.ok(countHan(newPage('main').text()) >= countHan(oldPage('main').text()), file + ' shorter main content');
    for (const selector of ['.site-header > nav', '.header-main > nav', '.site-footer > nav']) {
      assert.equal(newPage(selector).html(), oldPage(selector).html(), file + ' ' + selector);
    }
    if (file.startsWith('actresses/')) {
      assert.deepEqual(renderedTitles(newPage), renderedTitles(oldPage), file + ' actress titles');
    }
    if (!file.startsWith('works/')) continue;
    summary.workPages++;
    const oldBody = oldPage('.article-body').text();
    const newBody = newPage('.article-body').text();
    assert.ok(oldBody && newBody && countHan(newBody) >= countHan(oldBody), file + ' work body length');
    assert.equal(newBody, oldBody, file + ' work body text');
    const sourceLinks = ($page) => $page('.article-body a[href*="cc18.tv"]').toArray().map((node) => $page(node).attr('href'));
    assert.deepEqual(sourceLinks(newPage), sourceLinks(oldPage), file + ' existing Markdown source links');
    assert.deepEqual(jsonLd(newPage), jsonLd(oldPage), file + ' JSON-LD');
    const oldTitles = renderedTitles(oldPage);
    const newTitles = renderedTitles(newPage);
    for (const field of Object.keys(oldTitles)) {
      if (oldTitles[field] !== newTitles[field]) summary.workTitleChanges[field]++;
    }
    if (['works/dsod-165/index.html', 'works/ipzz-917/index.html', 'works/waaa-699/index.html'].includes(file)) {
      summary.examples[file] = {before: oldTitles, after: newTitles};
    }
  }
  if (process.env.BATCH8_AUDIT_JSON) writeFileSync(process.env.BATCH8_AUDIT_JSON, JSON.stringify(summary, null, 2) + '\n');
  console.log(JSON.stringify(summary));
});

test('保護路徑及 28 頁實驗保留標題、正文與收錄狀態', () => {
  assert.ok(process.env.BATCH8_BEFORE_DIST, 'Set BATCH8_BEFORE_DIST to an origin/main build.');
  assert.ok(experimentPaths.every((route) => batchThreeProtectedPaths.has(route)), 'experiment protection coverage');
  const before = protectedPageSnapshot(beforeDir);
  const after = protectedPageSnapshot(afterDir);
  checkProtectedPages(before, after);
  console.log('Protected routes compared: ' + Object.keys(after).length);
});

test('保護頁檢查會識別標題異動、正文縮減及新增 noindex', () => {
  assert.ok(process.env.BATCH8_BEFORE_DIST, 'Set BATCH8_BEFORE_DIST to an origin/main build.');
  const before = protectedPageSnapshot(beforeDir);
  const [route] = batchThreeProtectedPaths;
  for (const outcome of ['title', 'ogTitle', 'h1', 'shorter body', 'newly noindex']) {
    const after = structuredClone(before);
    if (outcome === 'shorter body') after[route].bodyHan--;
    else if (outcome === 'newly noindex') {
      before[route].noindex = false;
      after[route].noindex = true;
    } else after[route].titles[outcome] += '變更';
    assert.throws(() => checkProtectedPages(before, after), (error) => error.actual.includes(route + ' ' + outcome));
  }
  const missing = structuredClone(before);
  delete missing[route];
  assert.throws(() => checkProtectedPages(before, missing), /rendered protected routes/u);
});
