import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildWorkLastmodMap, loadGitLastmodMap} from '../src/lib/work-lastmod.mjs';
import {publishCommitDate, publishLastmodMap, writePublishLastmod, WORK_LASTMOD_PATH} from '../scripts/publish/lib/publish-lastmod.mjs';
import {allowedPublishPaths} from '../scripts/publish/lib/publisher.mjs';

const git = (cwd, args, env = {}) => execFileSync('git', args, {cwd, encoding: 'utf8', env: {...process.env, ...env}});
const review = (publishedAt) => `---\nstatus: published\npublishedAt: ${publishedAt}\n---\nbody\n`;

const fixture = () => {
  const cwd = mkdtempSync(join(tmpdir(), 'cc18-publish-lastmod-'));
  git(cwd, ['init', '-q']);
  git(cwd, ['config', 'user.email', 'test@example.invalid']);
  git(cwd, ['config', 'user.name', 'test']);
  mkdirSync(join(cwd, 'content/reviews'), {recursive: true});
  mkdirSync(join(cwd, 'data'), {recursive: true});
  const records = [];
  for (const [index, id] of ['OLD-001', 'OLD-002', 'OLD-003'].entries()) {
    records.push({id, review_status: 'published'});
    writeFileSync(join(cwd, `content/reviews/${id}.md`), review('2026-01-01'));
    writeFileSync(join(cwd, 'data/movie-registry.json'), JSON.stringify({records}));
    git(cwd, ['add', '-A']);
    const date = `2026-0${index + 2}-01T00:00:00Z`;
    git(cwd, ['commit', '-qm', id], {GIT_COMMITTER_DATE: date, GIT_AUTHOR_DATE: date});
  }
  return {cwd, records};
};

test('publish commit date is pinned to whole seconds', () => {
  assert.equal(publishCommitDate(new Date('2026-11-30T02:14:57.812Z')), '2026-11-30T02:14:57Z');
});

test('work-lastmod.json is a publisher-allowed path', () => {
  assert.ok(allowedPublishPaths('TEK-067').has(WORK_LASTMOD_PATH));
  // Editorial checkpoints carry official facts; dropping them turns main red with OFFICIAL_FACTS_MISSING.
  assert.ok(allowedPublishPaths('SNIS-786').has('data/official-facts/SNIS-786.json'));
  assert.ok(allowedPublishPaths('SNIS-786').has('data/official-listings/SNIS-786.json'));
});

test('lastmod stamped before the publish commit equals a post-commit refresh', () => {
  const {cwd, records} = fixture();
  records.push({id: 'NEW-001', review_status: 'published'});
  writeFileSync(join(cwd, 'data/movie-registry.json'), JSON.stringify({records}));
  writeFileSync(join(cwd, 'content/reviews/NEW-001.md'), review('2026-11-01'));
  const committedAt = publishCommitDate(new Date('2026-11-30T02:14:57.500Z'));
  const stamped = writePublishLastmod({cwd, isExcluded: () => false, changedPaths: ['content/reviews/NEW-001.md', 'data/movie-registry.json'], committedAt});
  assert.equal(stamped.get('/works/new-001/'), '2026-11-30T02:14:57.000Z');
  git(cwd, ['add', '-A']);
  git(cwd, ['commit', '-qm', 'content: publish NEW-001'], {GIT_COMMITTER_DATE: committedAt, GIT_AUTHOR_DATE: committedAt});

  // Same comparison as tests/work-lastmod.test.mjs runs on main.
  const expected = buildWorkLastmodMap({records, isExcluded: () => false, cwd, gitMap: loadGitLastmodMap(cwd), committedMap: new Map()});
  const committed = JSON.parse(readFileSync(join(cwd, WORK_LASTMOD_PATH), 'utf8')).entries;
  assert.deepEqual(committed, Object.fromEntries([...expected.entries()].sort(([a], [b]) => a.localeCompare(b))));
  assert.equal(git(cwd, ['status', '--porcelain']).trim(), '');
});

test('shallow history refuses to stamp instead of writing deploy-time dates', () => {
  assert.throws(() => publishLastmodMap({records: [], gitMap: new Map(), committedAt: '2026-11-30T00:00:00Z'}), /too shallow/u);
});
