import {readdir, readFile} from 'node:fs/promises';
import {join, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {load} from 'cheerio';
import {formatPerformerTitleName, performerTitleDecision} from '../../src/lib/performer-title-name.mjs';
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

export function isApprovedSharedPerformerTitle({title, paths}) {
  if (paths.length !== 2) return false;
  const ids = paths.map((path) => path.match(/^\/actresses\/cc18-tv-actor-(\d+)\/$/u)?.[1])
    .map((id) => id && 'cc18.tv:actor:' + id);
  if (ids.some((id) => !id)) return false;
  return ids.every((id, index) => {
    const decision = performerTitleDecision(id);
    if (!decision?.primary || decision.shared_title_with !== ids[1 - index]) return false;
    const heading = formatPerformerTitleName(decision.primary, decision.japanese, true);
    return title === formatPageTitle(heading + '作品與人物資料');
  });
}

export async function duplicatePageTitles(dist) {
  const titles = await readPageTitleIndex(dist);
  return [...titles].filter(([, paths]) => paths.length > 1)
    .map(([title, paths]) => ({title, paths: paths.sort()}))
    .filter((collision) => !isApprovedSharedPerformerTitle(collision));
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
