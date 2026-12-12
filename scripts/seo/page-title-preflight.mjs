import {readdir, readFile} from 'node:fs/promises';
import {join, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {load} from 'cheerio';
import {formatPageTitle} from '../../src/lib/site-brand.mjs';

const titleKey = (title) => title.normalize('NFC').trim().replace(/\s+/gu, ' ');

export async function readPageTitleIndex(dist) {
  const titles = new Map();
  const entries = await readdir(dist, {recursive: true, withFileTypes: true});
  for (const entry of entries) {
    if (!entry.isFile() || entry.name !== 'index.html') continue;
    const html = await readFile(join(entry.parentPath, entry.name), 'utf8');
    const raw = html.match(/<title>([^<]+)<\/title>/u)?.[1];
    if (!raw) continue;
    const title = titleKey(load(raw, {}, false).text());
    const directory = relative(dist, entry.parentPath).replaceAll('\\', '/');
    const path = directory ? '/' + directory + '/' : '/';
    if (!titles.has(title)) titles.set(title, []);
    titles.get(title).push(path);
  }
  return titles;
}

export async function duplicatePageTitles(dist) {
  const titles = await readPageTitleIndex(dist);
  return [...titles].filter(([, paths]) => paths.length > 1)
    .map(([title, paths]) => ({title, paths: paths.sort()}));
}

export function disambiguateNewWorkTitle(title, movieId, occupied = new Map()) {
  const encoded = (value) => titleKey(formatPageTitle(value));
  const ownsTitle = (value) => (occupied.get(encoded(value)) ?? []).every(
    (path) => path === '/works/' + movieId.toLowerCase() + '/',
  );
  if (ownsTitle(title)) return title;
  const prefix = movieId + '｜';
  const distinct = prefix + title.slice(0, 100 - prefix.length);
  if (ownsTitle(distinct)) return distinct;
  const fallback = movieId + ' 作品選片評析';
  if (ownsTitle(fallback)) return fallback;
  throw new Error(movieId + ': generated SEO title collides with a reserved work title');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const collisions = await duplicatePageTitles(fileURLToPath(new URL('../../dist', import.meta.url)));
  if (collisions.length) {
    console.error('CC18_DUPLICATE_PAGE_TITLES=' + JSON.stringify(collisions));
    process.exitCode = 1;
  }
}
