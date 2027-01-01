import {readdir, readFile, writeFile} from 'node:fs/promises';
import {relative, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {load} from 'cheerio';
import searchIndex from '../data/search-index-v1.json' with {type: 'json'};
import experiment from '../data/experiments/exp-28pages-20261213.json' with {type: 'json'};
import {layoutPilotIds} from '../src/lib/layout-pilot.mjs';
import {decodePath, internalUrl, matchRedirect, readRedirects} from './seo/static-links.mjs';
import {loadPerformerCatalog} from '../src/lib/performer-catalog.mjs';
import {performerPageAliases, performerPageTitleName} from '../src/lib/performer-title-name.mjs';
import {formatPageTitle} from '../src/lib/site-brand.mjs';
import {isApprovedSharedPerformerTitle} from './seo/page-title-preflight.mjs';
import {allowsWorkSeoNames} from '../src/lib/work-display-titles.mjs';
import {parsePerformerRouteSegment} from '../src/lib/performer-url.mjs';
import {loadPublicProfiles} from '../src/lib/performer-public-profile.mjs';
import {WORK_ROUTE_PREFIX} from '../src/lib/work-url.mjs';
import {loadPublicWorkProfiles} from '../src/lib/work-public-profile.mjs';
import {loadSeriesCatalog} from '../src/lib/series-catalog.mjs';
import {parseSeriesRouteSegment} from '../src/lib/series-identity.mjs';
import {PUBLIC_SITE_ORIGIN} from '../src/lib/site-origin.mjs';

const root = resolve(import.meta.dirname, '..');
const defaultDist = resolve(root, 'dist');
const siteOrigin = PUBLIC_SITE_ORIGIN;

async function filesUnder(directory) {
  const entries = await readdir(directory, {withFileTypes: true});
  const output = [];
  for (const entry of entries) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) output.push(...await filesUnder(path));
    else output.push(path);
  }
  return output;
}

const recordsFromHtml = (html, label) => {
  const records = [];
  for (const match of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    let parsed;
    try { parsed = JSON.parse(match[1]); } catch { throw new Error(`Invalid JSON-LD in ${label}`); }
    records.push(...(Array.isArray(parsed) ? parsed : [parsed]));
  }
  return records;
};

const asNameArray = (value) => {
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
};

const sameOrderedValues = (actual, expected) => (
  actual.length === expected.length && actual.every((value, index) => value === expected[index])
);

function validateVisiblePerformerAliases($, person, performer, expected) {
  const supplement = performer.encyclopedia?.preserve_profile === true;
  const heading = supplement ? $('article.encyclopedia header h2').first() : $('h1');
  const line = supplement ? $('article.encyclopedia .performer-pilot-aliases') : $('.performer-pilot-aliases');
  const matches = expected.length
    ? line.length === 1 && heading.nextAll().not('[data-performer-name-intro]').first().is(line) && line.text() === `又譯／常見寫法：${expected.join('、')}`
    : line.length === 0 && !Object.hasOwn(person, 'alternateName');
  if (!matches || (expected.length && !Array.isArray(person.alternateName))
    || !sameOrderedValues(asNameArray(person.alternateName), expected)) {
    throw new Error(`${performer.stable_performer_id}: Person alternateName must match the visible alias line after the profile or encyclopedia heading`);
  }
}

export const performerCanonical = (performer) => new URL(performer.href, siteOrigin).href;
export const seriesCanonical = (series) => new URL(series.href, siteOrigin).href;

const tagsWithAttribute = (html, tagName, attribute, expectedValue) => (
  [...html.matchAll(new RegExp(`<${tagName}\\b[^>]*>`, 'giu'))]
    .map(([tag]) => ({tag, value: tag.match(new RegExp(`\\b${attribute}="([^"]*)"`, 'iu'))?.[1]}))
    .filter(({value}) => value !== undefined && (expectedValue === undefined || value.toLowerCase() === expectedValue))
);

export function validatePerformerHtmlFileSet({allHtmlPaths, performers}) {
  const expected = new Set([
    'actresses/index.html',
    ...performers.map(({route_segment: segment}) => `actresses/${segment}/index.html`),
    ...performers.filter(({encyclopedia}) => encyclopedia).map(({route_segment: segment}) => `actresses/${segment}/works/index.html`),
  ]);
  const actual = allHtmlPaths.filter((path) => path.startsWith('actresses/'));
  const missing = [...expected].filter((path) => !actual.includes(path));
  const extra = actual.filter((path) => !expected.has(path));
  if (actual.length !== expected.size || missing.length || extra.length) {
    throw new Error(`Stable performer page set mismatch; missing=${missing.join(',') || 'none'} extra=${extra.join(',') || 'none'}`);
  }
  return true;
}

export function validateSeriesHtmlFileSet({allHtmlPaths, series}) {
  const expected = new Set([
    'series/index.html',
    ...series.map(({route_segment: segment}) => `series/${segment}/index.html`),
  ]);
  const actual = allHtmlPaths.filter((path) => path.startsWith('series/'));
  const missing = [...expected].filter((path) => !actual.includes(path));
  const extra = actual.filter((path) => !expected.has(path));
  if (actual.length !== expected.size || missing.length || extra.length) {
    throw new Error(`Stable series page set mismatch; missing=${missing.join(',') || 'none'} extra=${extra.join(',') || 'none'}`);
  }
  return true;
}

let publicProfiles = null;
let workPublicProfiles = null;

// sameAs is sourced from official profiles; birthDate still requires a public A/B grade full date.
function validatePublicProfileSchema({person, html, performer, publicProfile}) {
  const accounts = experiment.officialSocials[performer.route_segment] ?? [];
  const expectedSameAs = [...new Set([...(publicProfile?.jsonld?.sameAs ?? []), ...accounts.map(({url}) => url)])];
  if (accounts.length) {
    const $ = load(html);
    const links = new Set($('[data-exp28="actress"] a').map((_, node) => $(node).attr('href')).get());
    if (accounts.some(({url, source}) => !links.has(url) || !links.has(source))) {
      throw new Error(`${performer.stable_performer_id}: experiment social account and official source must appear together`);
    }
  }
  const actualSameAs = Object.hasOwn(person, 'sameAs') ? asNameArray(person.sameAs) : [];
  if (!sameOrderedValues(actualSameAs, expectedSameAs)) {
    throw new Error(`${performer.stable_performer_id}: unapproved Person sameAs is not allowed`);
  }
  const expectedBirth = publicProfile?.jsonld?.birthDate ?? '';
  if ((person.birthDate ?? '') !== expectedBirth) {
    throw new Error(`${performer.stable_performer_id}: Person birthDate must match the public-data block`);
  }
  const hasBlock = html.includes('data-public-profile');
  if (hasBlock !== Boolean(publicProfile?.rows?.length)) {
    throw new Error(`${performer.stable_performer_id}: public-data block must render exactly when public profile data exists`);
  }
}

export function validatePerformerPageHtml({performer, html, file = performer.href, publicProfile = null, japaneseName = null, romaji = null}) {
  const canonicalTags = tagsWithAttribute(html, 'link', 'rel', 'canonical');
  if (canonicalTags.length !== 1) {
    throw new Error(`${performer.stable_performer_id}: performer page requires exactly one canonical link in ${file}`);
  }
  const canonical = canonicalTags[0].tag.match(/\bhref="([^"]+)"/iu)?.[1];
  const expectedCanonical = performerCanonical(performer);
  if (canonical !== expectedCanonical) throw new Error(`${performer.stable_performer_id}: stable performer canonical mismatch in ${file}`);

  const robotsTags = tagsWithAttribute(html, 'meta', 'name', 'robots');
  const robotsValues = robotsTags.map(({tag}) => tag.match(/\bcontent="([^"]*)"/iu)?.[1] ?? '');
  const shouldIndex = performer.index_decision === 'INDEX_READY';
  if (shouldIndex && robotsValues.length > 1) {
    throw new Error(`${performer.stable_performer_id}: INDEX performer rendered duplicate robots metadata`);
  }
  if (shouldIndex && robotsValues.some((robots) => /(?:^|,)\s*noindex(?:,|$)/iu.test(robots))) {
    throw new Error(`${performer.stable_performer_id}: INDEX performer rendered noindex`);
  }
  if (!shouldIndex && (robotsValues.length !== 1 || robotsValues[0] !== 'noindex,follow')) {
    throw new Error(`${performer.stable_performer_id}: thin performer must render noindex,follow`);
  }

  const titleName = performerPageTitleName(performer, japaneseName);
  const expectedAliases = performerPageAliases(performer, titleName, romaji);
  const title = performer.encyclopedia && !performer.encyclopedia.preserve_profile
    ? `${titleName ?? performer.primary_display_name}作品年表與人物資料`
    : `${titleName ?? performer.metadata_identity_label}作品與人物資料`;
  const expectedTitle = formatPageTitle(title);
  const $ = load(html);
  const expectedH1 = titleName ?? performer.primary_display_name;
  if ($('h1').length !== 1 || $('h1').text() !== expectedH1) {
    throw new Error(`${file}: expected performer H1 ${expectedH1}`);
  }
  if ($('title').length !== 1 || $('title').text() !== expectedTitle
    || $('meta[property="og:title"]').attr('content') !== expectedTitle) {
    throw new Error(`${file}: expected performer title and og:title ${expectedTitle}`);
  }

  if (performer.encyclopedia) {
    const records = recordsFromHtml(html, file);
    const person = records.find((record) => record?.['@type'] === 'Person');
    const alternateNames = expectedAliases;
    const visibleAliases = $('[data-alias]').map((_, node) => $(node).text()).get();
    if ($('article[data-performer-id]').attr('data-performer-id') !== performer.stable_performer_id
      || person?.name !== performer.primary_display_name
      || person?.url !== expectedCanonical
      || !sameOrderedValues(asNameArray(person.alternateName), alternateNames)
      || !sameOrderedValues(visibleAliases, alternateNames)
      || !records.some((record) => record?.['@type'] === 'FAQPage')) {
      throw new Error(`${performer.stable_performer_id}: encyclopedia identity or schema mismatch`);
    }
    validateVisiblePerformerAliases($, person, performer, expectedAliases);
    validatePublicProfileSchema({person, html, performer, publicProfile});
    return {canonical: expectedCanonical, shouldIndex, alternateNames};
  }

  if (!html.includes(`data-performer-id="${performer.stable_performer_id}"`)
    || !new RegExp(`<code(?:\\s[^>]*)?>${performer.stable_performer_id}</code>`, 'u').test(html)) {
    throw new Error(`${performer.stable_performer_id}: visible stable performer identity is missing`);
  }

  const expectedDescription = `整理${performer.metadata_identity_label}的日文原名、經核准別名與已發布作品，本站收錄 ${performer.public_work_count} 部。`;
  if (!html.includes(`<meta name="description" content="${expectedDescription}">`)) {
    throw new Error(`${performer.stable_performer_id}: performer description is not neutral and deterministic`);
  }

  const records = recordsFromHtml(html, file);
  const people = records.filter((record) => record?.['@type'] === 'Person');
  const breadcrumbs = records.filter((record) => record?.['@type'] === 'BreadcrumbList');
  if (people.length !== 1 || breadcrumbs.length !== 1) {
    throw new Error(`${performer.stable_performer_id}: requires exactly one Person and one BreadcrumbList`);
  }
  if (records.some((record) => record?.['@type'] === 'VideoObject')) {
    throw new Error(`${performer.stable_performer_id}: performer page must not emit VideoObject`);
  }
  const person = people[0];
  if (person.name !== performer.primary_display_name || person.url !== expectedCanonical || person['@id'] !== expectedCanonical) {
    throw new Error(`${performer.stable_performer_id}: Person identity differs from visible stable identity`);
  }
  validatePublicProfileSchema({person, html, performer, publicProfile});
  validateVisiblePerformerAliases($, person, performer, expectedAliases);
  const alternateNames = asNameArray(person.alternateName);
  const change = performer.profile?.name_change;
  if (change) {
    const timeline = $('[aria-labelledby="performer-name-timeline-title"]');
    const sources = timeline.find('a').toArray().map((link) => $(link).attr('href'));
    if (timeline.find('time').attr('datetime') !== change.date
      || !timeline.text().includes(`由${change.from}改為${change.to}`)
      || !sameOrderedValues(sources, change.sources.map(({url}) => url))) {
      throw new Error(`${performer.stable_performer_id}: visible name timeline must match the dated sources`);
    }
  }
  const breadcrumb = breadcrumbs[0];
  if (breadcrumb.itemListElement?.at(-1)?.item !== expectedCanonical) {
    throw new Error(`${performer.stable_performer_id}: performer Breadcrumb canonical mismatch`);
  }
  if (breadcrumb.itemListElement?.at(-1)?.name !== performer.primary_display_name) {
    throw new Error(`${performer.stable_performer_id}: performer Breadcrumb name mismatch`);
  }
  return {canonical: expectedCanonical, shouldIndex, alternateNames};
}

export function validateWorkPublicProfile({html, id, publicProfile}) {
  const hasBlock = html.includes('data-work-public-profile');
  if (hasBlock !== Boolean(publicProfile?.rows?.length)) {
    throw new Error(`${id}: work public-data block must render exactly when official-facts-extra data is shown`);
  }
}

export function validateWorkSeoNames({html, file, id, performers}) {
  const $ = load(html);
  const article = recordsFromHtml(html, file).find((record) => record?.['@type'] === 'Article');
  if (!article) throw new Error(`${file}: missing Article`);
  const allowed = allowsWorkSeoNames(id);
  const expected = allowed ? performers.filter(({public_alias_names}) => public_alias_names.length) : [];
  const isLayoutPilot = layoutPilotIds.has(id);
  const names = $('.zh-source-title');
  const label = names.children('span');
  const title = names.children('b');
  const note = names.find('.zh-title-note');
  const titleWithoutNote = title.clone();
  titleWithoutNote.children('small.zh-title-note').remove();
  const zhTitle = titleWithoutNote.text();
  const titleJa = $('.fact-sheet .identity-lines b[lang="ja"]').text().trim();
  const alternateNames = allowed ? [...new Set([titleJa, zhTitle].filter(Boolean))] : [];
  const validNote = isLayoutPilot
    ? note.length === 1 && title.children().last().is(note) && note.is('small') && note.text() === '（本站譯）'
    : note.length === 0;
  if ((isLayoutPilot && names.length !== 1) || names.length > 1 || !validNote
    || (names.length && (!allowed || !zhTitle || !names.is('p.work-name-line[lang="zh-Hant"]')
      || !$('h1').next().is(names) || names.parents('details').length
      || label.length !== 1 || label.text() !== '中文片名：' || title.length !== 1
      || names.text() !== `中文片名：${zhTitle}${note.text()}`))
    || (alternateNames.length
      ? !Array.isArray(article.alternateName) || !sameOrderedValues(article.alternateName, alternateNames)
      : Object.hasOwn(article, 'alternateName'))) {
    throw new Error(`${file}: Article alternateName differs from the visible work titles`);
  }

  const lines = $('.work-details[open] .fact-sheet .work-performer-aliases').toArray();
  const people = (article.about ?? []).filter((item) => item?.['@type'] === 'Person');
  if (lines.length !== expected.length || $('.work-performer-aliases').length !== lines.length
    || people.length !== expected.length || expected.some((performer, index) => {
      const line = $(lines[index]);
      const person = people[index];
      return line.attr('data-alias-performer-id') !== performer.stable_performer_id
        || line.prev('a').attr('data-performer-id') !== performer.stable_performer_id
        || line.text() !== `（又譯：${performer.public_alias_names.join('、')}）`
        || person.name !== performer.primary_display_name || person.url !== performerCanonical(performer)
        || !Array.isArray(person.alternateName) || !sameOrderedValues(person.alternateName, performer.public_alias_names);
    })) {
    throw new Error(`${file}: Article performer alternateName differs from the visible work aliases`);
  }
}

export function validateSeriesPageHtml({series, html, file = series.href}) {
  const canonicalTags = tagsWithAttribute(html, 'link', 'rel', 'canonical');
  if (canonicalTags.length !== 1) {
    throw new Error(`${series.stable_series_id}: series page requires exactly one canonical link in ${file}`);
  }
  const canonical = canonicalTags[0].tag.match(/\bhref="([^"]+)"/iu)?.[1];
  const expectedCanonical = seriesCanonical(series);
  if (canonical !== expectedCanonical) throw new Error(`${series.stable_series_id}: stable series canonical mismatch in ${file}`);

  const robotsTags = tagsWithAttribute(html, 'meta', 'name', 'robots');
  const robotsValues = robotsTags.map(({tag}) => tag.match(/\bcontent="([^"]*)"/iu)?.[1] ?? '');
  const shouldIndex = series.index_decision === 'INDEX_READY';
  if (robotsValues.length !== 1) throw new Error(`${series.stable_series_id}: series page requires exactly one robots tag`);
  if (shouldIndex && /(?:^|,)\s*noindex(?:,|$)/iu.test(robotsValues[0])) {
    throw new Error(`${series.stable_series_id}: INDEX series rendered noindex`);
  }
  if (!shouldIndex && robotsValues[0] !== 'noindex,follow') {
    throw new Error(`${series.stable_series_id}: thin series must render noindex,follow`);
  }

  const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1]?.replace(/<[^>]+>/g, '').trim();
  if (h1 !== series.display_name) throw new Error(`${series.stable_series_id}: H1 differs from source display fallback`);
  if (!html.includes(`data-series-id="${series.stable_series_id}"`)
    || !new RegExp(`<code(?:\\s[^>]*)?>${series.stable_series_id}<\/code>`, 'u').test(html)) {
    throw new Error(`${series.stable_series_id}: visible stable series identity is missing`);
  }
  const boldText = [...html.matchAll(/<b\b[^>]*>([\s\S]*?)<\/b>/giu)]
    .map((match) => match[1].replace(/<[^>]+>/g, '').trim());
  if (!boldText.includes(series.source_name)) {
    throw new Error(`${series.stable_series_id}: visible source series name is missing`);
  }

  const expectedTitle = `${series.metadata_identity_label}系列作品整理｜JAV 影格`;
  const expectedDescription = `整理${series.metadata_identity_label}在本站已發布的作品，目前收錄 ${series.public_work_count} 部；卡片依本站來源檔日期新到舊。`;
  if (!html.includes(`<title>${expectedTitle}</title>`)) throw new Error(`${series.stable_series_id}: series title is not deterministic`);
  if (!html.includes(`<meta name="description" content="${expectedDescription}">`)) {
    throw new Error(`${series.stable_series_id}: series description is not deterministic`);
  }

  const records = recordsFromHtml(html, file);
  const collections = records.filter((record) => record?.['@type'] === 'CollectionPage');
  const breadcrumbs = records.filter((record) => record?.['@type'] === 'BreadcrumbList');
  if (collections.length !== 1 || breadcrumbs.length !== 1) {
    throw new Error(`${series.stable_series_id}: requires exactly one CollectionPage and one BreadcrumbList`);
  }
  if (records.some((record) => ['VideoObject', 'Person', 'CreativeWorkSeries'].includes(record?.['@type']))) {
    throw new Error(`${series.stable_series_id}: series page emitted an unapproved Schema type`);
  }
  const collection = collections[0];
  if (collection.name !== series.display_name || collection.url !== expectedCanonical || collection['@id'] !== expectedCanonical) {
    throw new Error(`${series.stable_series_id}: CollectionPage identity differs from visible stable identity`);
  }
  const itemList = collection.mainEntity;
  const expectedItems = series.public_works.map((card, index) => ({
    position: index + 1,
    name: card.catalog_code,
    item: new URL(card.href, siteOrigin).href,
  }));
  if (itemList?.['@type'] !== 'ItemList' || itemList.numberOfItems !== series.public_work_count
    || !sameOrderedValues(
      (itemList.itemListElement ?? []).map(({position, name, item}) => JSON.stringify({position, name, item})),
      expectedItems.map((item) => JSON.stringify(item)),
    )) {
    throw new Error(`${series.stable_series_id}: ItemList differs from catalog work order`);
  }
  const breadcrumb = breadcrumbs[0];
  if (breadcrumb.itemListElement?.at(-1)?.item !== expectedCanonical
    || breadcrumb.itemListElement?.at(-1)?.name !== series.display_name) {
    throw new Error(`${series.stable_series_id}: series Breadcrumb identity mismatch`);
  }
  return {canonical: expectedCanonical, shouldIndex};
}

export function validateWorkSeriesProjection({work, html, file = work.href}) {
  const linkTags = tagsWithAttribute(html, 'a', 'data-series-id');
  const actualLinks = linkTags.map(({tag}) => ({
    stable_series_id: tag.match(/\bdata-series-id="([^"]+)"/iu)?.[1],
    href: tag.match(/\bhref="([^"]+)"/iu)?.[1],
  }));
  const expectedLinks = work.series.map(({stable_series_id: id, href}) => ({stable_series_id: id, href}));
  if (!sameOrderedValues(actualLinks.map(JSON.stringify), expectedLinks.map(JSON.stringify))) {
    throw new Error(`${work.stable_movie_id}: work typed series links differ from catalog projection in ${file}`);
  }
  const records = recordsFromHtml(html, file);
  const articles = records.filter((record) => record?.['@type'] === 'Article');
  if (articles.length !== 1) throw new Error(`${work.stable_movie_id}: work requires exactly one Article Schema record`);
  const actualAbout = (articles[0].about ?? []).filter((item) => item?.['@type'] === 'Thing');
  const expectedAbout = work.series.map((series) => ({
    '@type': 'Thing',
    name: series.display_name,
    url: new URL(series.href, siteOrigin).href,
  }));
  if (!sameOrderedValues(actualAbout.map(JSON.stringify), expectedAbout.map(JSON.stringify))) {
    throw new Error(`${work.stable_movie_id}: Article series identity differs from visible typed series links`);
  }
  return true;
}

// Validate editorial anchors against actual prerendered routes. Edit only the
// opening and closing tags so the review text and nested formatting survive.
function unlinkMissingReviewTargets(html, pagePath, files, redirects, checkReviewLinks) {
  const $ = load(html, {sourceCodeLocationInfo: true});
  const tags = [];
  for (const node of $('.article-body a[href]')) {
    const url = internalUrl($(node).attr('href'), pagePath);
    if (!url || url.origin !== siteOrigin) continue;
    const path = decodePath(url.pathname);
    if (files.has(path) || files.has(path.replace(/\/?$/u, '/index.html')) || matchRedirect(redirects, path)) continue;
    if (checkReviewLinks) throw new Error(`${pagePath}: review link points to missing target ${$(node).attr('href')}`);
    const location = node.sourceCodeLocation;
    if (location?.startTag && location.endTag) tags.push(location.startTag, location.endTag);
  }
  for (const {startOffset, endOffset} of tags.sort((a, b) => b.startOffset - a.startOffset)) {
    html = html.slice(0, startOffset) + html.slice(endOffset);
  }
  return html;
}

export async function runPostbuildSeo({
  dist = defaultDist,
  loadCatalog = loadPerformerCatalog,
  loadSeries = loadSeriesCatalog,
  checkReviewLinks = process.env.CC18_CHECK_REVIEW_LINKS === '1',
} = {}) {
  const files = await filesUnder(dist);
  const publicFiles = new Set(files.map((path) => '/' + relative(dist, path).replaceAll('\\', '/')));
  const redirects = readRedirects(await readFile(resolve(dist, '_redirects'), 'utf8'));
  const robots = await readFile(resolve(dist, 'robots.txt'), 'utf8');
  if (!robots.includes(`Sitemap: ${siteOrigin}/sitemap-index.xml`)) {
    throw new Error('robots.txt points to a non-production Sitemap');
  }
  const sitemapIndex = await readFile(resolve(dist, 'sitemap-index.xml'), 'utf8');
  if (!sitemapIndex.includes(`<loc>${siteOrigin}/sitemap-0.xml</loc>`)) {
    throw new Error('Sitemap index points to a non-production URL');
  }
  const notFoundHtml = await readFile(resolve(dist, '404.html'), 'utf8');
  if (!notFoundHtml.includes('name="robots" content="noindex,follow"') || !notFoundHtml.includes('這個番號不在片單裡')) {
    throw new Error('Static 404 contract missing: dist/404.html must be a noindex guidance page');
  }
  const allHtmlFiles = files.filter((path) => path.endsWith('.html'));
  const htmlFiles = allHtmlFiles.filter((path) => path.endsWith('index.html'));
  const noindexUrls = new Set();
  const titles = new Map();
  const descriptions = new Map();
  const [catalog, seriesCatalog] = await Promise.all([loadCatalog(), loadSeries()]);
  const namesById = new Map(searchIndex.performers.map(({stable_actor_id, names, profile_names}) => [stable_actor_id, profile_names ?? names]));
  const expectedPerformerFiles = new Map(catalog.performers.map((performer) => [
    `actresses/${performer.route_segment}/index.html`, performer,
  ]));
  validatePerformerHtmlFileSet({
    allHtmlPaths: allHtmlFiles.map((path) => relative(dist, path).replaceAll('\\', '/')),
    performers: catalog.performers,
  });
  validateSeriesHtmlFileSet({
    allHtmlPaths: allHtmlFiles.map((path) => relative(dist, path).replaceAll('\\', '/')),
    series: seriesCatalog.series,
  });

  const performerResults = new Map();
  const expectedSeriesFiles = new Map(seriesCatalog.series.map((series) => [
    `series/${series.route_segment}/index.html`, series,
  ]));
  const expectedWorkSeriesFiles = new Map(seriesCatalog.ordered_series_by_work.map((work) => [
    work.href.replace(/^\//u, '').concat('index.html'), work,
  ]));
  const performersByWork = new Map(catalog.ordered_performers_by_work.map((work) => [
    work.stable_movie_id, work.performers,
  ]));
  const seriesResults = new Map();
  for (const path of htmlFiles) {
    const html = await readFile(path, 'utf8');
    const relativePath = relative(dist, path).replaceAll('\\', '/');
    const expectedPath = relativePath === 'index.html'
      ? '/'
      : `/${relativePath.slice(0, -'index.html'.length)}`;
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1];
    if (!canonical || !title || !description) throw new Error(`SEO metadata missing in ${path}`);
    if (canonical !== new URL(expectedPath, siteOrigin).href) {
      throw new Error(`Public canonical origin or path mismatch in ${relativePath}: ${canonical}`);
    }
    if (/name="robots" content="[^"]*noindex/i.test(html)) noindexUrls.add(canonical);
    const firstCanonical = titles.get(title);
    if (firstCanonical && !isApprovedSharedPerformerTitle({title, paths: [new URL(firstCanonical).pathname, expectedPath]})) {
      throw new Error(`Duplicate page title: ${title} (${firstCanonical} and ${canonical})`);
    }
    if (!firstCanonical) titles.set(title, canonical);
    if (descriptions.has(description)) throw new Error(`Duplicate meta description: ${description} (${descriptions.get(description)} and ${canonical})`);
    descriptions.set(description, canonical);
    const canonicalPathname = new URL(canonical).pathname;
    if (canonicalPathname.startsWith('/reviews/')) throw new Error(`Legacy review canonical remains after work URL migration: ${canonical}`);
    if (canonicalPathname.startsWith(WORK_ROUTE_PREFIX)) {
      const rendered = unlinkMissingReviewTargets(html, canonicalPathname, publicFiles, redirects, checkReviewLinks);
      if (rendered !== html) await writeFile(path, rendered);
      for (const required of ['name="rating" content="adult"', 'BreadcrumbList', '"@type":"Article"']) {
        if (!html.includes(required)) throw new Error(`Work SEO contract missing ${required}: ${canonical}`);
      }
      const work = expectedWorkSeriesFiles.get(relative(dist, path).replaceAll('\\', '/'));
      if (!work) throw new Error(`Work page has no series catalog projection: ${canonical}`);
      validateWorkSeriesProjection({work, html, file: relative(dist, path).replaceAll('\\', '/')});
      workPublicProfiles ??= await loadPublicWorkProfiles({root: process.cwd()});
      const workId = work.stable_movie_id.slice('cc18:'.length);
      validateWorkPublicProfile({html, id: workId, publicProfile: workPublicProfiles.get(workId) ?? null});
      validateWorkSeoNames({html, file: relativePath, id: workId,
        performers: performersByWork.get(work.stable_movie_id) ?? []});
    }
    if (relativePath === 'actresses/index.html') {
      if (/name="robots" content="[^"]*noindex/i.test(html)) throw new Error('Performer index must remain indexable');
      if (canonical !== `${siteOrigin}/actresses/`) throw new Error('Performer index canonical is invalid');
    } else if (expectedPerformerFiles.has(relativePath)) {
      const performer = expectedPerformerFiles.get(relativePath);
      parsePerformerRouteSegment(performer.route_segment);
      publicProfiles ??= await loadPublicProfiles({root: process.cwd()});
      const result = validatePerformerPageHtml({
        performer,
        html,
        file: relativePath,
        publicProfile: publicProfiles.get(performer.route_segment) ?? null,
        japaneseName: namesById.get(performer.stable_performer_id)?.name_ja?.value,
        romaji: namesById.get(performer.stable_performer_id)?.name_romaji?.value,
      });
      performerResults.set(performer.stable_performer_id, result);
    } else if (relativePath === 'series/index.html') {
      if (/name="robots" content="[^"]*noindex/i.test(html)) throw new Error('Series index must remain indexable');
      if (canonical !== `${siteOrigin}/series/`) throw new Error('Series index canonical is invalid');
    } else if (expectedSeriesFiles.has(relativePath)) {
      const series = expectedSeriesFiles.get(relativePath);
      parseSeriesRouteSegment(series.route_segment);
      const result = validateSeriesPageHtml({series, html, file: relativePath});
      seriesResults.set(series.stable_series_id, result);
    }
  }

  if (performerResults.size !== catalog.performers.length) throw new Error('Not every catalog performer received an SEO validation result');
  if (seriesResults.size !== seriesCatalog.series.length) throw new Error('Not every catalog series received an SEO validation result');

  const sitemapPaths = files.filter((item) => /sitemap-\d+\.xml$/.test(item));
  for (const path of sitemapPaths) {
    let xml = await readFile(path, 'utf8');
    xml = xml.replace(/<url><loc>([^<]+)<\/loc><\/url>/g, (block, url) => noindexUrls.has(url) ? '' : block);
    await writeFile(path, xml);
    for (const url of noindexUrls) {
      if (xml.includes(`<loc>${url}</loc>`)) throw new Error(`Noindex URL remains in sitemap: ${url}`);
    }
  }

  const sitemapText = (await Promise.all(sitemapPaths.map((path) => readFile(path, 'utf8')))).join('\n');
  if (!sitemapText.includes(`<loc>${siteOrigin}/actresses/</loc>`)) throw new Error('Performer index is missing from sitemap');
  const sitemapUrls = [...sitemapText.matchAll(/<loc>([^<]+)<\/loc>/gu)].map((match) => match[1]);
  if (sitemapUrls.some((url) => !url.startsWith(`${siteOrigin}/`))) {
    throw new Error('Sitemap contains a non-production URL');
  }
  const sitemapPerformerDetails = sitemapUrls
    .filter((url) => url.startsWith(`${siteOrigin}/actresses/`) && url !== `${siteOrigin}/actresses/`);
  const expectedIndexedDetails = catalog.performers
    .filter(({index_decision: decision}) => decision === 'INDEX_READY')
    .flatMap((performer) => [performerCanonical(performer), ...(performer.encyclopedia ? [new URL(`${performer.href}works/`, siteOrigin).href] : [])])
    .sort();
  if (!sameOrderedValues([...sitemapPerformerDetails].sort(), expectedIndexedDetails)) {
    throw new Error(`Performer sitemap set mismatch: ${sitemapPerformerDetails.join(',') || 'none'}`);
  }
  if (!sitemapText.includes(`<loc>${siteOrigin}/series/</loc>`)) throw new Error('Series index is missing from sitemap');
  const sitemapSeriesDetails = sitemapUrls
    .filter((url) => url.startsWith(`${siteOrigin}/series/`) && url !== `${siteOrigin}/series/`);
  const expectedIndexedSeries = seriesCatalog.series
    .filter(({index_decision: decision}) => decision === 'INDEX_READY')
    .map(seriesCanonical)
    .sort();
  if (!sameOrderedValues([...sitemapSeriesDetails].sort(), expectedIndexedSeries)) {
    throw new Error(`Series sitemap set mismatch: ${sitemapSeriesDetails.join(',') || 'none'}`);
  }

  console.log(`SEO postbuild valid: ${htmlFiles.length} page(s), ${noindexUrls.size} noindex URL(s), ${catalog.performers.length} stable performer pages, ${seriesCatalog.series.length} stable series pages and exact sitemap/schema sets passed.`);
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  await runPostbuildSeo();
}
