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
  const date = value instanceof Date ? value : new Date(value);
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

export function lastmodForWork(id, {gitMap = new Map(), markdown, factsExists} = {}) {
  const {publishedAt, updatedAt} = parseFrontmatterDates(markdown);
  const reviewPath = `content/reviews/${id}.md`;
  const factsPath = `data/official-facts/${id}.json`;
  const gitDates = [gitMap.get(reviewPath)];
  if (factsExists !== false) gitDates.push(gitMap.get(factsPath));
  return pickWorkLastmod({gitDates, frontmatterUpdated: updatedAt, publishedAt});
}

export function buildWorkLastmodMap({
  records,
  isExcluded,
  cwd = process.cwd(),
  gitMap = loadGitLastmodMap(cwd),
  readMarkdown = (id) => readFileSync(resolve(cwd, 'content/reviews', `${id}.md`), 'utf8'),
  factsExists = (id) => existsSync(resolve(cwd, 'data/official-facts', `${id}.json`)),
} = {}) {
  const map = new Map();
  for (const record of records ?? []) {
    if (record.review_status !== 'published') continue;
    if (isExcluded?.(record.id)) continue;
    let markdown = '';
    try { markdown = readMarkdown(record.id); } catch { continue; }
    const lastmod = lastmodForWork(record.id, {gitMap, markdown, factsExists: factsExists(record.id)});
    map.set(`/works/${String(record.id).toLowerCase()}/`, lastmod);
  }
  return map;
}
