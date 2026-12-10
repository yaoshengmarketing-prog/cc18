import {mkdir, readdir, readFile, writeFile} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {parseArgs} from 'node:util';
import {load} from 'cheerio';
import {decodePath, isInternalWebUrl, matchRedirect, readRedirects} from './static-links.mjs';
import {classifyHref, hasFragmentTarget, resolveLinkTarget} from './html-link-targets.mjs';
import {isExcluded} from '../../src/lib/exclusions.mjs';
import {PUBLIC_SITE_ORIGIN as origin} from '../../src/lib/site-origin.mjs';
import {loadPublishedMovieCardCatalog} from '../../src/lib/movie-master.mjs';
import {loadPublishedTopicCatalog} from '../../src/lib/topic-catalog.mjs';

const root = resolve(import.meta.dirname, '../..');
const aggregateRoute = /^\/(?:actresses|series|months|studios|prefixes|tags)(?:\/|$)/u;
const isWork = (path) => /^\/works\/[^/]+\/$/u.test(path);
const excluded = (path) => isExcluded(/^\/works\/([^/]+)\/?$/u.exec(path)?.[1]);

function noindexReason(path, canonicalTags) {
  if (path === '/search/') return 'search';
  if (path === '/404.html') return 'errorPage';
  if (path.startsWith('/preview/')) return 'preview';
  if (path.startsWith('/actresses/')) return 'performerWorkCount';
  if (path.startsWith('/tags/')) {
    const id = path.split('/')[2];
    return canonicalTags.has(id) || id.startsWith('source-') ? 'tagWorkCount' : 'tagKind';
  }
  if (/^\/(series|months|studios|prefixes)\//u.test(path)) return 'aggregateWorkCount';
  return 'other';
}

async function audit(dist) {
  const [entries, redirectsText, sitemapIndex, catalog, topics] = await Promise.all([
    readdir(dist, {recursive: true, withFileTypes: true}),
    readFile(resolve(dist, '_redirects'), 'utf8'),
    readFile(resolve(dist, 'sitemap-index.xml'), 'utf8'),
    loadPublishedMovieCardCatalog(),
    loadPublishedTopicCatalog(),
  ]);
  const files = new Set(entries.filter((entry) => entry.isFile()).map(({parentPath, name}) =>
    '/' + resolve(parentPath, name).slice(dist.length + 1).replaceAll('\\', '/')));
  const redirects = readRedirects(redirectsText);
  const byPath = new Map();
  for (const file of [...files].sort()) {
    if (!file.endsWith('.html')) continue;
    const path = file.replace(/(?<=\/)index\.html$/u, '');
    const $ = load(await readFile(resolve(dist, file.slice(1)), 'utf8'));
    const canonical = $('head link[rel~="canonical"]').map((_, node) => $(node).attr('href')).get();
    const noindex = $('head meta[name="robots" i], head meta[name="googlebot" i]')
      .toArray().some((node) => /(?:^|[\s,])(?:noindex|none)(?=$|[\s,])/iu.test($(node).attr('content') ?? ''));
    const refresh = $('head meta[http-equiv="refresh" i]').attr('content')?.match(/;\s*url\s*=\s*(.+)$/iu)?.[1];
    const documentUrl = new URL(path, origin);
    const base = URL.parse($('base[href]').first().attr('href') ?? '', documentUrl) ?? documentUrl;
    const hrefs = $('a[href], area[href]').map((_, node) => $(node).attr('href')).get();
    const anchors = new Set($('[id], a[name]').toArray().flatMap((node) => [node.attribs.id, node.name === 'a' ? node.attribs.name : undefined].filter(Boolean)));
    byPath.set(path, {canonical, noindex, refresh, hrefs, anchors, base, documentUrl});
  }

  const statusOf = (url) => {
    const path = decodePath(url.pathname);
    if (excluded(path)) return {status: 410, path};
    const redirect = matchRedirect(redirects, path);
    if (redirect) return redirect;
    if (url.hostname === 'cc18.pages.dev' || url.origin !== origin) {
      return {status: 301, path, target: origin + url.pathname + url.search};
    }
    if (path === '/404.html' || path === '/404/') return {status: 404, path};
    if (byPath.get(path)?.refresh) return {status: 302, path, target: byPath.get(path).refresh};
    if (!byPath.has(path)) {
      const pretty = path.endsWith('/index.html') ? path.slice(0, -'index.html'.length) : path + '/';
      if (byPath.has(pretty)) return {status: 301, path, target: pretty};
    }
    return {status: byPath.has(path) || files.has(path) ? 200 : 404, path};
  };

  const indexable = (path, page) => !page.noindex
    && statusOf(new URL(path, origin)).status === 200
    && page.canonical.length === 1 && page.canonical[0] === new URL(path, origin).href;
  const indexablePaths = new Set([...byPath].filter(([path, page]) => indexable(path, page)).map(([path]) => path));
  const expectedWorks = new Set(catalog.cards.map(({href}) => href));
  const works = new Map();
  for (const work of [...expectedWorks].sort()) {
    works.set(work, {href: work, indexable: indexablePaths.has(work), depth: null, inboundLinks: 0, inboundPages: 0, indexableInboundLinks: 0, indexableInboundPages: 0});
  }
  const canonicalTags = new Set(topics.map(({id}) => id));
  const noindexByPage = new Map();
  const noindexInventory = {};
  for (const [path, page] of byPath) {
    if (!page.noindex) continue;
    const type = path.split('/')[1].replace(/\.html$/u, '');
    const reason = noindexReason(path, canonicalTags);
    const group = noindexInventory[type] ??= {pages: 0, linkedPages: 0, inboundLinks: 0, reasons: {}};
    group.pages++;
    group.reasons[reason] = (group.reasons[reason] ?? 0) + 1;
    noindexByPage.set(path, {group, inboundLinks: 0});
  }

  const broken = [];
  const redirectLinks = [];
  const malformedLinks = [];
  const externalLinks = new Map();
  const linkCounts = {internal: 0, fragments: 0, external: 0, other: 0, malformed: 0};
  const edges = new Map();
  const outbound = {works: 0, indexableAggregates: 0, noindex: 0, other: 0, redirects: 0, broken: 0};
  for (const [source, {hrefs, base, documentUrl}] of byPath) {
    const edgesFromSource = new Set();
    edges.set(source, edgesFromSource);
    const sourceIndexable = indexablePaths.has(source);
    for (const [href, count] of Map.groupBy(hrefs, (href) => href).entries()) {
      const occurrences = count.length;
      const {type: kind, url} = classifyHref(href, base);
      linkCounts[kind] += occurrences;
      if (kind === 'malformed') malformedLinks.push({source, href, occurrences});
      if (kind === 'external') {
        const external = externalLinks.get(url.href) ?? {url: url.href, occurrences: 0, sources: []};
        external.occurrences += occurrences;
        external.sources.push({source, href, occurrences});
        externalLinks.set(url.href, external);
      }
      // The browser may repair a malformed href into a usable same-site link.
      if (kind !== 'internal' && !(kind === 'malformed' && url && isInternalWebUrl(url))) continue;

      // An in-page jump works on an already displayed error page as well.
      const sameDocument = url.hash && url.href.split('#', 1)[0] === documentUrl.href;
      const initial = sameDocument ? {path: source, status: 200} : statusOf(url);
      const {path, status, target} = initial;
      const final = status >= 300 && status < 400 ? resolveLinkTarget(url, statusOf) : {...initial, url};
      const finalPage = byPath.get(final.path);
      const hash = final.url?.hash ?? url.hash;
      if (hash) linkCounts.fragments += occurrences;
      const issue = final.issue ?? (final.status >= 400 ? 'missingPage'
        : finalPage && hash && !hasFragmentTarget(hash, finalPage.anchors) ? 'missingFragment' : null);
      let type = 'other';
      if (issue) {
        broken.push({source, href, issue, status: final.status, target: final.url?.href ?? final.target, occurrences});
        type = 'broken';
      } else if (status >= 300) {
        redirectLinks.push({source, href, status, target, externalTarget: final.externalTarget, occurrences});
        type = 'redirects';
      } else if (path !== source) {
        const first = !edgesFromSource.has(path);
        edgesFromSource.add(path);
        const work = works.get(path);
        const noindex = noindexByPage.get(path);
        if (noindex) {
          type = 'noindex';
          noindex.inboundLinks += occurrences;
        } else if (work?.indexable) {
          type = 'works';
        } else if (indexablePaths.has(path) && (aggregateRoute.test(path) || path.startsWith('/latest/'))) {
          type = 'indexableAggregates';
        }
        if (work) {
          work.inboundLinks += occurrences;
          work.inboundPages += Number(first);
          if (sourceIndexable) {
            work.indexableInboundLinks += occurrences;
            work.indexableInboundPages += Number(first);
          }
        }
      } else {
        // Query and fragment variants of the source page do not add graph edges.
        continue;
      }
      if (isWork(source)) outbound[type] += occurrences;
    }
  }
  for (const {group, inboundLinks} of noindexByPage.values()) {
    group.inboundLinks += inboundLinks;
    group.linkedPages += Number(inboundLinks > 0);
  }

  const distances = new Map([['/', 0]]);
  const queue = ['/'];
  for (const source of queue) {
    for (const target of edges.get(source) ?? []) {
      if (distances.has(target)) continue;
      distances.set(target, distances.get(source) + 1);
      queue.push(target);
    }
  }
  const depth = {within1: 0, within2: 0, within3: 0, deeper: 0, unreachable: 0};
  for (const work of works.values()) {
    work.depth = distances.get(work.href) ?? null;
    if (!work.indexable) continue;
    if (work.depth === null) {
      depth.unreachable++;
    } else {
      depth.within1 += Number(work.depth <= 1);
      depth.within2 += Number(work.depth <= 2);
      depth.within3 += Number(work.depth <= 3);
      depth.deeper += Number(work.depth > 3);
    }
  }

  const $index = load(sitemapIndex, {xml: true});
  const shards = $index('sitemapindex > sitemap > loc').map((_, node) => $index(node).text()).get();
  if (!shards.length) throw new Error('Sitemap index lists no shards');
  const sitemap = {urls: 0, workLastmod: 0, nonWorkLastmod: 0, issues: []};
  const seen = new Set();
  for (const shard of shards) {
    const url = new URL(shard);
    if (url.origin !== origin || !/^\/sitemap-\d+\.xml$/u.test(url.pathname)) throw new Error('Unexpected sitemap shard: ' + shard);
    const $ = load(await readFile(resolve(dist, url.pathname.slice(1)), 'utf8'), {xml: true});
    if (!$('urlset').length) throw new Error('Missing sitemap urlset: ' + shard);
    for (const node of $('urlset > url')) {
      const loc = $(node).children('loc').text();
      const target = URL.parse(loc);
      const result = target?.origin === origin ? statusOf(target) : null;
      sitemap.urls++;
      const page = result && byPath.get(result.path);
      const reasons = [];
      if (!result || result.status !== 200 || !page) reasons.push('not200Page');
      if (page && (page.canonical.length !== 1 || page.canonical[0] !== loc)) reasons.push('notSelfCanonical');
      if (page?.noindex) reasons.push('noindex');
      if (result && excluded(result.path)) reasons.push('excludedWork');
      if (seen.has(loc)) reasons.push('duplicate');
      seen.add(loc);
      if ($(node).children('lastmod').length) sitemap[isWork(result?.path ?? '') ? 'workLastmod' : 'nonWorkLastmod']++;
      if (reasons.length) sitemap.issues.push({url: loc, status: result?.status ?? null, reasons});
    }
  }
  for (const href of expectedWorks) {
    const url = new URL(href, origin).href;
    if (!seen.has(url)) sitemap.issues.push({url, reasons: ['missingPublishedWork']});
  }

  const total = Object.values(outbound).reduce((sum, count) => sum + count, 0);
  const outboundPercent = Object.fromEntries(Object.entries(outbound).map(([type, count]) =>
    [type, total ? Number((100 * count / total).toFixed(2)) : 0]));
  const workDetails = [...works.values()];
  return {
    pages: byPath.size,
    indexablePages: indexablePaths.size,
    indexableWorks: workDetails.filter((work) => work.indexable).length,
    depth,
    workOutbound: {total, counts: outbound, percent: outboundPercent},
    broken,
    redirectLinks,
    linkCounts,
    malformedLinks,
    externalLinks: [...externalLinks.values()].sort((a, b) => a.url.localeCompare(b.url)),
    sitemap,
    noindexInventory,
    works: workDetails,
  };
}

const {values} = parseArgs({options: {
  dist: {type: 'string', default: resolve(root, 'dist')},
  output: {type: 'string'},
  check: {type: 'boolean'},
}});
const report = await audit(resolve(values.dist));
if (values.output) {
  await mkdir(dirname(resolve(values.output)), {recursive: true});
  await writeFile(values.output, JSON.stringify(report, null, 2) + '\n');
}
const shortfall = report.works.filter((work) => !work.indexable || work.depth === null || work.depth > 3 || work.indexableInboundPages < 2);
console.log(JSON.stringify({
  indexableWorks: report.indexableWorks,
  depth: report.depth,
  workOutbound: report.workOutbound,
  brokenLinks: report.broken.reduce((sum, link) => sum + link.occurrences, 0),
  redirectLinks: report.redirectLinks.reduce((sum, link) => sum + link.occurrences, 0),
  linkCounts: report.linkCounts,
  uniqueExternalLinks: report.externalLinks.length,
  sitemap: report.sitemap,
  worksBelowThreshold: shortfall.length,
  noindexInventory: report.noindexInventory,
}, null, 2));
if (report.malformedLinks.length) console.warn('Malformed link URLs:', report.malformedLinks);
if (values.check && (report.broken.length || report.sitemap.issues.length || shortfall.length)) {
  if (report.broken.length) console.error('Broken links:', report.broken);
  if (shortfall.length) console.error('Works failing indexability, depth or distinct indexable inbound page requirements:', shortfall);
  process.exitCode = 1;
}
