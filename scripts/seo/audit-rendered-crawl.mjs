import {readFileSync, readdirSync} from 'node:fs';
import {join, relative, resolve, sep} from 'node:path';
import {load} from 'cheerio';

const dist = resolve(process.argv[2] ?? 'dist');
const origin = 'https://jav.com.tw';
const routes = new Map();
const sitemap = new Set();
const inbound = new Map();
const reachable = new Set();

function pathFor(href, source) {
  try {
    const url = new URL(href, new URL(source, origin));
    return url.origin === origin ? url.pathname : null;
  } catch {
    return null;
  }
}

for (const file of readdirSync(dist, {recursive: true}).map((entry) => join(dist, entry))) {
  if (/[/\\]sitemap-\d+\.xml$/u.test(file)) {
    const $ = load(readFileSync(file, 'utf8'), {xml: true});
    for (const element of $('url > loc')) {
      const route = pathFor($(element).text(), '/');
      if (route) sitemap.add(route);
    }
  }
  if (!/[\\/]index\.html$/u.test(file)) continue;
  const route = '/' + relative(dist, file).split(sep).slice(0, -1).join('/');
  const pathname = route === '/' ? route : route + '/';
  const $ = load(readFileSync(file, 'utf8'));
  const links = new Set();
  const outbound = new Map();
  const content = $('main').first();
  for (const element of $('a[href]')) {
    const anchor = $(element);
    const href = anchor.attr('href');
    const target = pathFor(href, pathname);
    if (target && target !== pathname) links.add(target);
    if (!target && /^https?:\/\//iu.test(href)) {
      const label = anchor.text().trim();
      if (!outbound.has(href)) outbound.set(href, new Set());
      outbound.get(href).add(label);
    }
  }
  routes.set(pathname, {
    links,
    outbound: [...outbound].map(([href, labels]) => ({href, labels: [...labels]})),
    renderedMain: Boolean(content.text().trim()),
    images: content.find('img[src]').length,
  });
}

for (const [source, {links}] of routes) {
  for (const destination of links) {
    if (!routes.has(destination)) continue;
    if (!inbound.has(destination)) inbound.set(destination, []);
    inbound.get(destination).push(source);
  }
}

const pending = ['/'];
for (const pathname of pending) {
  if (reachable.has(pathname)) continue;
  reachable.add(pathname);
  for (const link of routes.get(pathname)?.links ?? []) {
    if (routes.has(link) && !reachable.has(link)) pending.push(link);
  }
}

const pages = [...routes].map(([path, page]) => ({
  path,
  sitemap: sitemap.has(path),
  reachable: reachable.has(path),
  inbound: (inbound.get(path) ?? []).sort(),
  links: [...page.links].sort(),
  outbound: page.outbound,
  renderedMain: page.renderedMain,
  images: page.images,
}));
const worksAndPerformers = pages.filter(({path}) => /^\/(?:works|actresses)\/[^/]+\/$/u.test(path));
const orphans = worksAndPerformers.filter(({inbound: sources}) => !sources.length).map(({path}) => path);
const unreachable = worksAndPerformers.filter(({reachable}) => !reachable).map(({path}) => path);
console.log(JSON.stringify({sitemapUrls: sitemap.size, pages, orphans, unreachable}));
