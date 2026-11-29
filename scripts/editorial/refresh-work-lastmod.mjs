#!/usr/bin/env node
// Rebuild data/work-lastmod.json from full git history plus frontmatter dates.
// Cloudflare Pages typically sees only a shallow checkout, so the committed
// map is what the live sitemap uses.
import {readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {
  buildWorkLastmodMap,
  gitMapIsUsable,
  loadGitLastmodMap,
} from '../../src/lib/work-lastmod.mjs';
import {isExcluded} from '../../src/lib/exclusions.mjs';

const cwd = process.cwd();
const gitMap = loadGitLastmodMap(cwd);
if (!gitMapIsUsable(gitMap)) {
  console.error('git history is too shallow to refresh data/work-lastmod.json');
  process.exit(1);
}
const registry = JSON.parse(readFileSync(resolve(cwd, 'data/movie-registry.json'), 'utf8'));
const map = buildWorkLastmodMap({
  records: registry.records,
  isExcluded,
  cwd,
  gitMap,
  committedMap: new Map(),
});
const entries = Object.fromEntries([...map.entries()].sort(([a], [b]) => a.localeCompare(b)));
const payload = {
  generated_from: 'git last-commit of content/reviews and data/official-facts, plus frontmatter modifiedAt/updatedAt/updated/publishedAt',
  entries,
};
writeFileSync(resolve(cwd, 'data/work-lastmod.json'), `${JSON.stringify(payload, null, 2)}\n`);
console.log(`wrote ${Object.keys(entries).length} lastmod entries`);
