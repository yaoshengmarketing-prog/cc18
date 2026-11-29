// Sitemap lastmod for a published work: the latest of git last-commit
// times (review markdown and official-facts JSON) and frontmatter
// modifiedAt / updatedAt / updated, falling back to publishedAt.
import {execFileSync} from 'node:child_process';
import {readFileSync, existsSync} from 'node:fs';
import {resolve} from 'node:path';

export function parseFrontmatterDates(markdown) {
  const text = String(markdown ?? '');
  const publishedAt = /^publishedAt:\s*(\S+)/m.exec(text)?.[1] ?? null;
  const updatedAt = /^(?:modifiedAt|updatedAt|updated):\s*(\S+)/m.exec(text)?.[1] ?? null;
  return {publishedAt, updatedAt};
}

export function toLastmodIso(value) {
  if (value == null || value === '') return undefined;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? undefined : value.toISOString();
  }
  let text = String(value).trim();
  if ((text.startsWith('"') && text.endsWith('"')) || (text.startsWith("'") && text.endsWith("'"))) {
    text = text.slice(1, -1).trim();
  }
  if (!text) return undefined;
  // Date-only frontmatter must be stable across timezones (Windows vs CI).
  const date = /^\d{4}-\d{2}-\d{2}$/u.test(text)
    ? new Date(text + 'T00:00:00.000Z')
    : new Date(text);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

export function pickWorkLastmod({gitDates = [], frontmatterUpdated, publishedAt} = {}) {
  const candidates = [...gitDates, frontmatterUpdated, publishedAt]
    .map(toLastmodIso)
    .filter(Boolean);
  if (!candidates.length) return undefined;
  return candidates.reduce((latest, iso) => (Date.parse(iso) >= Date.parse(latest) ? iso : latest));
}

export function parseGitNameOnlyLog(text) {
  const map = new Map();
  let current = null;
  for (const raw of String(text ?? '').split(/\r?\n/u)) {
    const line = raw.trim();
    if (!line) continue;
    if (/^\d{4}-\d{2}-\d{2}T/u.test(line)) {
      current = line;
      continue;
    }
    if (!current) continue;
    const path = line.replaceAll('\\', '/');
    if (!map.has(path)) map.set(path, current);
  }
  return map;
}

export function loadGitLastmodMap(cwd = process.cwd()) {
  try {
    const text = execFileSync(
      'git',
      ['log', '--format=%cI', '--name-only', '--', 'content/reviews', 'data/official-facts'],
      {cwd, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024},
    );
    return parseGitNameOnlyLog(text);
  } catch {
    return new Map();
  }
}

export function gitMapIsUsable(gitMap, {minDistinctDates = 3} = {}) {
  const dates = new Set([...gitMap.values()].map(toLastmodIso).filter(Boolean));
  return dates.size >= minDistinctDates;
}

export function loadCommittedLastmodMap(cwd = process.cwd()) {
  const file = resolve(cwd, 'data/work-lastmod.json');
  if (!existsSync(file)) return new Map();
  try {
    const data = JSON.parse(readFileSync(file, 'utf8'));
    const entries = data?.entries && typeof data.entries === 'object' && !Array.isArray(data.entries)
      ? data.entries
      : {};
    const map = new Map();
    for (const [key, value] of Object.entries(entries)) {
      const iso = toLastmodIso(value);
      if (!iso) continue;
      const path = key.startsWith('/works/') ? key : `/works/${String(key).toLowerCase()}/`;
      map.set(path, iso);
    }
    return map;
  } catch {
    return new Map();
  }
}

export function lastmodForWork(id, {gitMap = new Map(), committedIso, markdown, factsExists} = {}) {
  const {publishedAt, updatedAt} = parseFrontmatterDates(markdown);
  const reviewPath = `content/reviews/${id}.md`;
  const factsPath = `data/official-facts/${id}.json`;
  const gitDates = [gitMap.get(reviewPath)];
  if (factsExists !== false) gitDates.push(gitMap.get(factsPath));
  return pickWorkLastmod({gitDates: [...gitDates, committedIso], frontmatterUpdated: updatedAt, publishedAt});
}

export function buildWorkLastmodMap({
  records,
  isExcluded,
  cwd = process.cwd(),
  gitMap,
  committedMap,
  readMarkdown = (id) => readFileSync(resolve(cwd, 'content/reviews', `${id}.md`), 'utf8'),
  factsExists = (id) => existsSync(resolve(cwd, 'data/official-facts', `${id}.json`)),
} = {}) {
  // Cloudflare Pages (and Actions default checkout) often have a shallow or
  // single-commit tree, which would stamp every work with the deploy HEAD date.
  // Prefer a committed lastmod map in that case; use live git only when history
  // has enough distinct dates, and always take the latest of all sources.
  const committed = committedMap ?? loadCommittedLastmodMap(cwd);
  const autoLoadedGit = gitMap === undefined;
  let git = autoLoadedGit ? loadGitLastmodMap(cwd) : gitMap;
  if (autoLoadedGit && !gitMapIsUsable(git)) git = new Map();
  const map = new Map();
  for (const record of records ?? []) {
    if (record.review_status !== 'published') continue;
    if (isExcluded?.(record.id)) continue;
    let markdown = '';
    try { markdown = readMarkdown(record.id); } catch { continue; }
    const path = `/works/${String(record.id).toLowerCase()}/`;
    const lastmod = lastmodForWork(record.id, {
      gitMap: git,
      committedIso: committed.get(path),
      markdown,
      factsExists: factsExists(record.id),
    });
    map.set(path, lastmod);
  }
  return map;
}
