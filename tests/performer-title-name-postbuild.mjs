import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {createMarkdownProcessor, parseFrontmatter} from '@astrojs/markdown-remark';
import {existsSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {join, relative, resolve} from 'node:path';
import test from 'node:test';
import {load} from 'cheerio';
import experiment from '../data/experiments/exp-28pages-20261213.json' with {type: 'json'};
import {approvedPerformerChineseName, approvedPerformerTitleNames, formatPerformerTitleName} from '../src/lib/performer-title-name.mjs';
import {batchThreeProtectedPaths} from '../src/lib/batch-three-protection.mjs';
import {checkProtectedPages, countHan, hasNoindex, protectedPageSnapshot, renderedTitles} from '../scripts/check-batch-three-protection.mjs';

import {creditedNameChanges, useApprovedCreditedNames} from '../src/lib/credited-performer-names.mjs';
import {excludedWorkIdFromHref as workIdFromHref, remarkUnlinkExcludedWorks, remarkUnlinkPlaybackSources} from '../src/lib/public-outbound.mjs';
import {performerHref} from '../src/lib/performer-url.mjs';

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

const sourceRelations = new Map();
function relationsFor(code) {
  if (!sourceRelations.has(code)) {
    const path = resolve(import.meta.dirname, '../data/source-records', code + '.json');
    sourceRelations.set(code, existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')).source_relations?.performers ?? [] : []);
  }
  return sourceRelations.get(code);
}
const protectedWork = (file) => batchThreeProtectedPaths.has('/' + file.replace(/index\.html$/u, ''));
function compareWorkCopy($, code, protectedPage) {
  const changesFor = (id) => protectedPage ? [] : creditedNameChanges(relationsFor(id));
  const text = (node, changes) => {
    if (node.attribs?.lang === 'ja') return $(node).text();
    if (node.type === 'text') return useApprovedCreditedNames(node.data, changes, {preserveOfficial: true});
    const target = node.name === 'a' && workIdFromHref(node.attribs.href);
    return (node.children ?? []).map((child) => text(child, target ? changesFor(target.toUpperCase()) : changes)).join('');
  };
  return $('.article-body').toArray().map((node) => text(node, changesFor(code))).join('');
}
// These two revisions bound the copy that had already been reviewed before this
// change. A later main edit cannot use the historical copy as its expectation.
const historicalMain = '4c1f021d87d73aa590614c0eba4f1f9ef5cc65af';
const reviewedCopy = 'a036774a3a8ec74f78039334d06f35241eb74b3e';
const repoRoot = resolve(import.meta.dirname, '..');
let historicalMarkdown;
const historyCache = new Map();
function historyForReview(code) {
  if (historyCache.has(code)) return historyCache.get(code);
  const path = 'content/reviews/' + code + '.md';
  const readRevision = (rev) => execFileSync('git', ['show', rev + ':' + path], {
    cwd: repoRoot, stdio: ['ignore', 'pipe', 'ignore'], encoding: 'utf8',
  });
  const baseline = readFileSync(resolve(beforeDir, '..', path), 'utf8');
  const original = readRevision(historicalMain);
  const reviewed = readRevision(reviewedCopy);
  const normalizeEol = (text) => text.replace(/\r\n/gu, '\n');
  const history = {path, sameBaseline: normalizeEol(baseline) === normalizeEol(original),
    before: parseFrontmatter(original), after: parseFrontmatter(reviewed)};
  historyCache.set(code, history);
  return history;
}
async function expectedReviewCopy(file, code) {
  const history = historyForReview(code);
  assert.ok(history.sameBaseline, file + ' main review has changed');
  const {content: body, frontmatter} = history.after;
  assert.notEqual(body, history.before.content, file + ' no earlier reviewed copy change');
  historicalMarkdown ??= await createMarkdownProcessor({remarkPlugins: [remarkUnlinkPlaybackSources, remarkUnlinkExcludedWorks]});
  const rendered = await historicalMarkdown.render(body, {frontmatter, fileURL: pathToFileURL(resolve(repoRoot, history.path))});
  return compareWorkCopy(load('<div class="article-body">' + rendered.code + '</div>'), code, false);
}

function compareWorkSchemas(oldPage, newPage, code, file) {
  const before = jsonLd(oldPage).flatMap((text) => JSON.parse(text));
  const after = jsonLd(newPage).flatMap((text) => JSON.parse(text));
  const relations = relationsFor(code);
  const changes = creditedNameChanges(relations);
  const nameIds = new Map(relations.map(({stable_source_id: id}) => [id, performerHref(id)]));
  const nameCopy = (value) => useApprovedCreditedNames(value, changes);
  const titleCopy = (value) => {
    let result = nameCopy(value);
    for (const {stable_source_id: id} of relations) {
      const names = approvedPerformerTitleNames(id);
      if (names?.name_ja && names.display_name_zh_tw) {
        const paired = formatPerformerTitleName(names.display_name_zh_tw, names.name_ja, true);
        result = result?.replaceAll(paired, names.display_name_zh_tw);
      }
    }
    return result;
  };
  const withoutNames = (entry) => {
    if (entry['@type'] === 'Article') {
      const {about, headline, description, alternateName, ...fields} = entry;
      return {...fields, alternateName: alternateName?.map(nameCopy)};
    }
    if (entry['@type'] === 'VideoObject') {
      const {name, description, ...fields} = entry;
      return fields;
    }
    return entry;
  };
  assert.deepEqual(after.map(withoutNames), before.map(withoutNames), file + ' JSON-LD fields');
  const compareField = (type, field, canonicalize, selectCopy) => {
    const original = before.find((entry) => entry['@type'] === type);
    if (!original) return;
    const published = after.find((entry) => entry['@type'] === type);
    if (canonicalize(original[field]) === canonicalize(published[field])) return;
    const history = historyForReview(code);
    assert.ok(history.sameBaseline, file + ' ' + type + ' baseline review changed');
    assert.equal(canonicalize(original[field]), canonicalize(selectCopy(history.before.frontmatter)),
      file + ' original ' + type + '.' + field);
    assert.equal(canonicalize(published[field]), canonicalize(selectCopy(history.after.frontmatter)),
      file + ' reviewed ' + type + '.' + field);
  };
  compareField('VideoObject', 'name', titleCopy, (data) => data.socialTitle);
  compareField('VideoObject', 'description', nameCopy, (data) => data.shortReview);
  compareField('Article', 'description', nameCopy, (data) => data.shortReview);
  compareField('Article', 'headline', titleCopy, (data) =>
    data.editorialFormat === 'selection-analysis-v1' ? (data.workTitle ?? data.title) : data.title);
  for (const oldArticle of before.filter((entry) => entry['@type'] === 'Article')) {
    const article = after.find((entry) => entry['@type'] === 'Article');
    const topics = (items) => items.filter((item) => typeof item !== 'string' && item?.['@type'] !== 'Person');
    assert.deepEqual(topics(article.about), topics(oldArticle.about), file + ' JSON-LD non-cast topics');
    const cast = (items) => items.filter((item) => typeof item === 'string');
    const [oldCode, ...oldCast] = cast(oldArticle.about);
    assert.equal(oldCode, code, file + ' baseline catalog code');
    const baselineReview = parseFrontmatter(readFileSync(resolve(beforeDir, '..', 'content/reviews', code + '.md'), 'utf8'));
    assert.deepEqual(oldCast, baselineReview.frontmatter.actress ?? [], file + ' baseline JSON-LD cast order');
    const expected = oldCast.map((name, index) => approvedPerformerChineseName(relations[index]?.stable_source_id) ?? name);
    assert.deepEqual(cast(article.about), [code, ...expected], file + ' JSON-LD cast identities');
    const personEntries = (items) => items.filter((item) => item?.['@type'] === 'Person');
    const newPeople = personEntries(article.about);
    for (const person of personEntries(oldArticle.about)) {
      const record = newPeople.find((entry) => entry.url === person.url);
      assert.ok(record, file + ' JSON-LD Person URL ' + person.url);
      const {name, alternateName = [], ...other} = person;
      const {name: newName, alternateName: newAliases = [], ...newOther} = record;
      assert.deepEqual(newOther, other, file + ' JSON-LD Person fields');
      const id = relations.find(({stable_source_id: id}) => performerHref(id) === new URL(person.url).pathname)?.stable_source_id;
      assert.equal(newName, approvedPerformerChineseName(id) ?? name, file + ' JSON-LD Person identity');
      const key = (value) => value.replace(/\s/gu, '');
      for (const alias of [name, ...alternateName]) {
        assert.ok([newName, ...newAliases].map(key).includes(key(alias)), file + ' JSON-LD alias ' + alias);
      }
    }
    for (const person of newPeople) {
      assert.ok([...nameIds.values()].includes(new URL(person.url).pathname), file + ' JSON-LD unexpected Person identity');
    }
  }
}

test('全部已建置頁面保留，無新增 noindex，作品正文、JSON-LD 及演員標題保留', async () => {
  assert.ok(process.env.BATCH8_BEFORE_DIST, 'Set BATCH8_BEFORE_DIST to an origin/main build.');
  const beforeFiles = htmlFiles(beforeDir);
  const afterFiles = htmlFiles(afterDir);
  assert.ok(beforeFiles.length > 0);
  assert.deepEqual(afterFiles, beforeFiles, 'HTML page set');
  const summary = {
    htmlCount: afterFiles.length, changedPages: 0, workPages: 0, workTitleChanges: {title: 0, ogTitle: 0, h1: 0},
    actressPages: 0, actressTitleChanges: {title: 0, ogTitle: 0, h1: 0},
    noindexBefore: 0, noindexAfter: 0, examples: {},
  };
  const failures = [];
  for (const file of beforeFiles) {
    try {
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
      const actress = /^actresses\/cc18-tv-actor-(\d+)\/index\.html$/u.exec(file);
      if (actress) {
        const route = '/' + file.replace(/index\.html$/u, '');
        const oldTitles = renderedTitles(oldPage);
        const newTitles = renderedTitles(newPage);
        const approved = approvedPerformerTitleNames('cc18.tv:actor:' + actress[1]);
        if (batchThreeProtectedPaths.has(route)) {
          assert.equal(newPage('main').text(), oldPage('main').text(), file + ' protected profile body');
        }
        if (!approved || wasNoindex || batchThreeProtectedPaths.has(route)) {
          const expectedTitles = actress[1] === '44598' ? {
            h1: '櫻由乃（桜ゆの）',
            title: '櫻由乃（桜ゆの）作品與人物資料｜JAV 影格',
            ogTitle: '櫻由乃（桜ゆの）作品與人物資料｜JAV 影格',
          } : oldTitles;
          assert.deepEqual(newTitles, expectedTitles, file + ' preserved profile titles');
        } else if (Object.keys(oldTitles).some((field) => newTitles[field] !== oldTitles[field])) {
          const heading = formatPerformerTitleName(approved.display_name_zh_tw, approved.name_ja, true);
          assert.equal(newTitles.h1, heading, file + ' approved profile H1');
          assert.match(newTitles.title.slice(heading.length), /^作品(?:年表)?與人物資料｜JAV 影格$/u, file + ' profile title suffix');
          assert.ok(newTitles.title.startsWith(heading), file + ' approved profile title');
          assert.equal(newTitles.ogTitle, newTitles.title, file + ' profile og:title');
          summary.actressPages++;
          for (const field of Object.keys(oldTitles)) {
            if (newTitles[field] !== oldTitles[field]) summary.actressTitleChanges[field]++;
          }
        }
      } else if (file.startsWith('actresses/')) {
        assert.deepEqual(renderedTitles(newPage), renderedTitles(oldPage), file + ' actress directory or works titles');
      }
      if (!file.startsWith('works/')) continue;
      summary.workPages++;
      const oldBody = oldPage('.article-body').text();
      const newBody = newPage('.article-body').text();
      assert.ok(oldBody && newBody && countHan(newBody) >= countHan(oldBody), file + ' work body length');
      const code = file.split('/')[1].toUpperCase();
      const frozen = protectedWork(file);
      const oldCopy = compareWorkCopy(oldPage, code, frozen);
      const newCopy = compareWorkCopy(newPage, code, frozen);
      const expectedCopy = frozen || oldCopy === newCopy ? oldCopy : await expectedReviewCopy(file, code);
      assert.equal(newCopy, expectedCopy, file + ' work body text');
      const bodyLinks = ($) => $('.article-body a[href]').toArray().map((node) => $(node).attr('href'));
      assert.deepEqual(bodyLinks(newPage), bodyLinks(oldPage), file + ' body link destinations');
      assert.equal(newPage('.article-body [lang="ja"]').text(), oldPage('.article-body [lang="ja"]').text(), file + ' annotated Japanese text');
      const sourceLinks = ($page) => $page('.article-body a[href*="cc18.tv"]').toArray().map((node) => $page(node).attr('href'));
      assert.deepEqual(sourceLinks(newPage), sourceLinks(oldPage), file + ' existing Markdown source links');
      if (frozen) assert.deepEqual(jsonLd(newPage), jsonLd(oldPage), file + ' protected JSON-LD');
      else compareWorkSchemas(oldPage, newPage, code, file);
      const oldTitles = renderedTitles(oldPage);
      const newTitles = renderedTitles(newPage);
      for (const field of Object.keys(oldTitles)) {
        if (oldTitles[field] !== newTitles[field]) summary.workTitleChanges[field]++;
      }
      if (['works/dsod-165/index.html', 'works/ipzz-917/index.html', 'works/waaa-699/index.html'].includes(file)) {
        summary.examples[file] = {before: oldTitles, after: newTitles};
      }
    } catch (error) {
      if (!(error instanceof assert.AssertionError)) throw error;
      failures.push(error.message.split('\n')[0]);
    }
  }
  assert.deepEqual(failures, []);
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
