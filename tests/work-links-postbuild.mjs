import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import test from 'node:test';
import {load} from 'cheerio';
import {frontmatterValue} from '../scripts/publish/lib/publisher.mjs';
import {getCoverComparison} from '../src/lib/cover-check.mjs';

const dist = new URL('../dist/', import.meta.url);
const readPage = (path) => load(readFileSync(new URL(path, dist), 'utf8'));
const checkCoverLink = (anchor, href, code) => {
  assert.equal(anchor.length, 1, code);
  assert.equal(anchor.text(), '前往 CC18 核對本片 ↗', code);
  assert.equal(anchor.attr('href'), href, code);
  assert.equal(anchor.attr('target'), '_blank', code);
  assert.equal(anchor.attr('rel'), 'sponsored nofollow noopener noreferrer', code);
};
const validateLink = ($, selector, href, text) => {
  const anchor = $(selector);
  assert.equal(anchor.length, 1, selector);
  assert.equal(anchor.attr('href'), href);
  assert.equal(anchor.attr('target'), '_blank');
  assert.equal(anchor.attr('rel'), 'sponsored noopener noreferrer');
  assert.match(anchor.text(), text);
};

test('work templates link the review’s source and retain a text-only H1, including protected works', () => {
  const workDirs = readdirSync(new URL('works/', dist), {withFileTypes: true}).filter((entry) => entry.isDirectory());
  assert.ok(workDirs.length > 0);
  const coverPage = readPage('cover-check/index.html');
  const listedCards = new Map(coverPage('.cover-check-card').toArray().map((card) => [
    coverPage(card).find('h2 a').text(), coverPage(card),
  ]));
  assert.ok(listedCards.size > 0);
  for (const {name} of workDirs) {
    const code = name.toUpperCase();
    const $ = readPage('works/' + name + '/index.html');
    const review = readFileSync(new URL('../content/reviews/' + code + '.md', import.meta.url), 'utf8');
    const href = frontmatterValue(review, 'sourceUrl') ?? 'https://cc18.tv/';
    validateLink($, '.work-source-actions > a:first-of-type.work-source-primary', href, /前往 CC18 觀看本片/u);
    validateLink($, 'a.work-cover-link:has(.work-hero-cover img)', href, /點圖前往 CC18 觀看/u);
    validateLink($, '.work-after-article a[href^="https://cc18.tv/"]', href, /CC18 本片頁面/u);
    assert.equal($('h1 a').length, 0, name);

    const comparison = getCoverComparison(code);
    const workLink = $('section[aria-labelledby="cover-comparison-title"] .cover-check-link');
    if (comparison) {
      checkCoverLink(workLink, href, code);
      const explanation = $('#cover-comparison-title + p').text();
      for (const term of ['五官', '臉型', '美白', '磨皮', '妝感', '睫毛', '身材', '封面殺手', '封面詐欺']) {
        assert.ok(explanation.includes(term), code + ' ' + term);
      }
    } else assert.equal($('.cover-check-link').length, 0, code);
    if (comparison?.score != null) {
      const card = listedCards.get(code);
      assert.ok(card, code);
      assert.equal(card.find('h2 a').attr('href'), '/works/' + name + '/#cover-comparison-title', code);
      checkCoverLink(card.find('.cover-check-link'), href, code);
      listedCards.delete(code);
    }
  }
  assert.deepEqual([...listedCards.keys()], []);
});

test('promoting the only former alias to the main name retains the linked Person', () => {
  for (const [code, count] of [['apak-342', 1], ['waaa-704', 2]]) {
    const $ = readPage('works/' + code + '/index.html');
    const schemas = JSON.parse($('script[type="application/ld+json"]').first().text());
    const people = schemas.find((record) => record['@type'] === 'Article').about
      .filter((record) => record['@type'] === 'Person');
    assert.equal(people.length, count, code);
    const person = people.find(({url}) => url === 'https://jav.com.tw/actresses/cc18-tv-actor-34984/');
    assert.equal(person?.name, '釋愛麗絲', code);
    assert.ok(person.alternateName.includes('釈アリス'), code);
    assert.equal($('.fact-sheet a[href="/actresses/cc18-tv-actor-34984/"]').text(), person.name, code);
  }
});

test('header promotion and visible link styles apply outside the works template', () => {
  const $ = readPage('works/dsod-165/index.html');
  for (const page of [$, readPage('works/waaa-699/index.html'), readPage('actresses/index.html'), readPage('index.html')]) {
    validateLink(page, 'a.source-pill', 'https://cc18.tv/', /來源檔：CC18/u);
  }
  assert.ok($('.work-identity-links a.work-lookup-tag').length > 0);
  assert.ok($('.selection-analysis a, .article-body a').length > 0);
  const css = $('link[rel="stylesheet"]').toArray()
    .map((node) => readFileSync(new URL($(node).attr('href').slice(1), dist), 'utf8')).join('');
  const textStyle = css.match(/main :where\([^{}]+\) a:where\(:not\([^{}]+\)\)\s*\{([^{}]+)\}/u)?.[1];
  const chipStyle = css.match(/\.work-quick-links a,\s*\.work-lookup-tag\s*\{([^{}]+)\}/u)?.[1];
  assert.match(textStyle ?? '', /text-decoration:\s*underline/u);
  assert.match(textStyle ?? '', /text-underline-offset:\s*0?\.2em/u);
  assert.match(chipStyle ?? '', /min-height:\s*36px/u);
  assert.match(chipStyle ?? '', /border-radius:\s*999px/u);
  assert.ok(!/\.(?:site-header|site-footer)\s+nav\s+a\s*\{[^}]*text-decoration:\s*underline/u.test(css));
});

test('representative published works show each credited name in title, og:title and H1', () => {
  for (const [code, name, supporting] of [
    ['dsod-165', '大槻響（大槻ひびき）', '依本詩織（依本しおり）'],
    ['ipzz-917', '長濱蜜璃（長浜みつり）', null],
  ]) {
    const $ = readPage('works/' + code + '/index.html');
    const titles = [$('title').text(), $('meta[property="og:title"]').attr('content'), $('h1').text()];
    for (const [i, title] of titles.entries()) {
      assert.ok(title.includes(name), code + ' ' + i + ' ' + title);
      assert.ok([...title].length <= (i === 0 ? 60 : 70));
      if (supporting) assert.ok(title.includes(supporting), code + ' ' + i + ' ' + title);
    }
  }
});

test('cover overview publishes one page description, two rankings and five visible criteria', () => {
  const $ = readPage('cover-check/index.html');
  const title = $('title').text();
  const heading = $('.cover-check h1').text();
  const description = $('meta[name="description"]').attr('content');
  assert.equal($('meta[name="description"]').length, 1);
  assert.equal($('meta[property="og:description"]').length, 1);
  assert.equal($('meta[property="og:description"]').attr('content'), description);
  for (const field of [title, heading, description]) {
    for (const term of ['封面殺手', '封面詐欺', '封面殺手榜']) assert.ok(field.includes(term), term);
  }
  for (const term of ['封面還原度實測', '五官', '臉型', '美白', '磨皮', '妝感', '睫毛', '身材']) {
    assert.ok(description.includes(term), term);
  }
  const schema = $('script[type="application/ld+json"]').toArray().map((script) => JSON.parse($(script).text()));
  assert.deepEqual(schema.map((node) => node['@type']).sort(), ['BreadcrumbList', 'CollectionPage']);
  const collection = schema.find((node) => node['@type'] === 'CollectionPage');
  assert.equal(collection.description, description);
  assert.equal(collection.url, $('link[rel="canonical"]').attr('href'));

  assert.match($('#cover-sort option[value="asc"]').text(), /封面殺手榜.*由低到高/u);
  assert.match($('#cover-sort option[value="desc"]').text(), /高還原榜.*由高到低/u);
  assert.match($('#cover-quick-sort').text(), /封面殺手榜.*由低到高/u);
  assert.equal($('#cover-check-criteria').text(), '五大評比核心');
  const criteria = $('[aria-labelledby="cover-check-criteria"] li strong').toArray().map((node) => $(node).text());
  assert.deepEqual(criteria, ['五官輪廓', '臉型', '膚質、美白與磨皮', '妝感與睫毛落差', '身材線條']);
  assert.equal($('#cover-count').text(), $('.cover-check-card').length + ' 部作品');

  const hiddenCopy = $('.cover-check').find(
    '[hidden], [aria-hidden="true"], [style*="display:none"], [style*="display: none"], ' +
    '[style*="visibility:hidden"], [style*="visibility: hidden"], .sr-only, .visually-hidden',
  ).text();
  assert.doesNotMatch(hiddenCopy, /封面殺手|封面詐欺|封面殺手榜/u);
});
