// Publisher-side lastmod: the publish commit must carry its own
// data/work-lastmod.json entry, otherwise main's lastmod:test turns red
// after every automated publish. The entry is derived from git history plus
// the publish commit's own (pinned) committer date, so it equals what
// `npm run lastmod:refresh` would write after the commit lands.
import {readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {buildWorkLastmodMap, gitMapIsUsable, loadGitLastmodMap} from '../../../src/lib/work-lastmod.mjs';

export const WORK_LASTMOD_PATH = 'data/work-lastmod.json';

// Git stores whole seconds; pin the commit date to the same value we stamp.
export const publishCommitDate = (now = new Date()) => new Date(Math.floor(now.getTime() / 1000) * 1000).toISOString().replace('.000Z', 'Z');

export const serializeWorkLastmod = (map) => `${JSON.stringify({
  generated_from: 'git last-commit of content/reviews and data/official-facts, plus frontmatter modifiedAt/updatedAt/updated/publishedAt',
  entries: Object.fromEntries([...map.entries()].sort(([a], [b]) => a.localeCompare(b))),
}, null, 2)}\n`;

export const publishLastmodMap = ({records, isExcluded, cwd, gitMap, changedPaths = [], committedAt, readMarkdown, factsExists}) => {
  if (!gitMapIsUsable(gitMap)) throw Object.assign(new Error('git history is too shallow to stamp data/work-lastmod.json'), {code: 'PUBLISH_GIT_FAILED'});
  const projected = new Map(gitMap);
  for (const path of changedPaths) {
    const normalized = path.replaceAll('\\', '/');
    if (/^(?:content\/reviews|data\/official-facts)\//u.test(normalized)) projected.set(normalized, committedAt);
  }
  return buildWorkLastmodMap({records, isExcluded, cwd, gitMap: projected, committedMap: new Map(), readMarkdown, factsExists});
};

export const writePublishLastmod = ({cwd, isExcluded, changedPaths, committedAt}) => {
  const registry = JSON.parse(readFileSync(resolve(cwd, 'data/movie-registry.json'), 'utf8'));
  const map = publishLastmodMap({records: registry.records, isExcluded, cwd, gitMap: loadGitLastmodMap(cwd), changedPaths, committedAt});
  writeFileSync(resolve(cwd, WORK_LASTMOD_PATH), serializeWorkLastmod(map));
  return map;
};
