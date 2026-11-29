import assert from 'node:assert/strict';
import test from 'node:test';
import {
  parseFrontmatterDates,
  toLastmodIso,
  parseGitNameOnlyLog,
  pickWorkLastmod,
  lastmodForWork,
  buildWorkLastmodMap,
  gitMapIsUsable,
  loadCommittedLastmodMap,
  loadGitLastmodMap,
} from '../src/lib/work-lastmod.mjs';

test('pickWorkLastmod uses the latest of git and frontmatter, else publishedAt', () => {
  assert.equal(
    pickWorkLastmod({
      gitDates: ['2026-11-29T14:07:11+08:00', '2026-11-29T15:03:29+08:00'],
      frontmatterUpdated: '2026-11-20',
      publishedAt: '2026-09-23',
    }),
    '2026-11-29T07:03:29.000Z',
  );
  assert.equal(
    pickWorkLastmod({gitDates: [], frontmatterUpdated: '2026-11-29', publishedAt: '2026-09-23'}),
    '2026-11-29T00:00:00.000Z',
  );
  assert.equal(
    pickWorkLastmod({gitDates: [], publishedAt: '2026-09-23'}),
    '2026-09-23T00:00:00.000Z',
  );
  assert.equal(pickWorkLastmod({gitDates: ['not-a-date']}), undefined);
});

test('parseGitNameOnlyLog keeps the first (newest) commit date per path', () => {
  const map = parseGitNameOnlyLog(`2026-11-29T15:03:29+08:00

data/official-facts/FNS-233.json
data/official-facts/HUBLK-081.json

2026-11-29T14:07:11+08:00

content/reviews/FNS-233.md
content/reviews/HUBLK-081.md
data/official-facts/FNS-233.json

2026-09-23T12:00:00+08:00

content/reviews/FNS-233.md
`);
  assert.equal(map.get('content/reviews/FNS-233.md'), '2026-11-29T14:07:11+08:00');
  assert.equal(map.get('data/official-facts/FNS-233.json'), '2026-11-29T15:03:29+08:00');
  assert.equal(map.get('content/reviews/HUBLK-081.md'), '2026-11-29T14:07:11+08:00');
});

test('lastmodForWork prefers official-facts git date over publishedAt', () => {
  const markdown = 'publishedAt: 2026-09-23\nstatus: published\n';
  const gitMap = parseGitNameOnlyLog(`2026-11-29T15:03:29+08:00

data/official-facts/FNS-233.json

2026-11-29T14:07:11+08:00

content/reviews/FNS-233.md
`);
  assert.equal(
    lastmodForWork('FNS-233', {gitMap, markdown, factsExists: true}),
    '2026-11-29T07:03:29.000Z',
  );
  const withUpdated = 'publishedAt: 2026-09-23\nmodifiedAt: 2026-11-29T20:00:00+08:00\n';
  assert.equal(
    lastmodForWork('FNS-233', {gitMap, markdown: withUpdated, factsExists: true}),
    '2026-11-29T12:00:00.000Z',
  );
});

test('buildWorkLastmodMap skips unpublished and excluded IDs', () => {
  const gitMap = parseGitNameOnlyLog(`2026-11-29T14:07:11+08:00

content/reviews/FNS-233.md
content/reviews/YST-360.md
`);
  const markdowns = {
    'FNS-233': 'publishedAt: 2026-09-23\n',
    'YST-360': 'publishedAt: 2026-09-01\nmodifiedAt: 2026-11-01\n',
  };
  const map = buildWorkLastmodMap({
    records: [
      {id: 'FNS-233', review_status: 'published'},
      {id: 'DRAFT-1', review_status: 'draft'},
      {id: 'YST-360', review_status: 'published'},
    ],
    isExcluded: (id) => id === 'YST-360',
    gitMap,
    committedMap: new Map(),
    readMarkdown: (id) => markdowns[id],
    factsExists: () => false,
  });
  assert.equal(map.get('/works/fns-233/'), '2026-11-29T06:07:11.000Z');
  assert.equal(map.has('/works/draft-1/'), false);
  assert.equal(map.has('/works/yst-360/'), false);
});

test('parseFrontmatterDates accepts updated as well as modifiedAt', () => {
  assert.deepEqual(parseFrontmatterDates('publishedAt: 2026-09-23\nupdated: 2026-11-28\n'), {
    publishedAt: '2026-09-23',
    updatedAt: '2026-11-28',
  });
});

test('toLastmodIso strips YAML quotes and treats date-only values as UTC', () => {
  assert.equal(toLastmodIso('"2026-11-29"'), '2026-11-29T00:00:00.000Z');
  assert.equal(toLastmodIso('2026-11-29'), '2026-11-29T00:00:00.000Z');
  assert.equal(
    pickWorkLastmod({
      gitDates: ['2026-11-29T00:55:15+08:00'],
      frontmatterUpdated: '"2026-11-29"',
      publishedAt: '2026-09-06',
    }),
    '2026-11-29T00:00:00.000Z',
  );
});

test('gitMapIsUsable rejects a single-date (shallow checkout) map', () => {
  const one = parseGitNameOnlyLog(`2026-11-29T15:56:08+08:00

content/reviews/FNS-233.md
content/reviews/HUBLK-081.md
data/official-facts/FNS-233.json
`);
  assert.equal(gitMapIsUsable(one), false);
  const many = parseGitNameOnlyLog(`2026-11-29T15:56:08+08:00

content/reviews/A.md

2026-11-29T15:03:29+08:00

content/reviews/B.md

2026-11-29T14:07:11+08:00

content/reviews/C.md
`);
  assert.equal(gitMapIsUsable(many), true);
});

test('lastmodForWork and buildWorkLastmodMap use committed dates when git is empty', () => {
  const markdown = 'publishedAt: 2026-09-23\nstatus: published\n';
  assert.equal(
    lastmodForWork('FNS-233', {
      gitMap: new Map(),
      committedIso: '2026-11-29T15:03:29+08:00',
      markdown,
      factsExists: false,
    }),
    '2026-11-29T07:03:29.000Z',
  );
  const built = buildWorkLastmodMap({
    records: [{id: 'FNS-233', review_status: 'published'}],
    gitMap: new Map(),
    committedMap: new Map([['/works/fns-233/', '2026-11-29T15:03:29+08:00']]),
    readMarkdown: () => markdown,
    factsExists: () => false,
  });
  assert.equal(built.get('/works/fns-233/'), '2026-11-29T07:03:29.000Z');
});

test('loadCommittedLastmodMap reads data/work-lastmod.json entries', async () => {
  const os = await import('node:os');
  const path = await import('node:path');
  const fs = await import('node:fs');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'work-lastmod-'));
  fs.mkdirSync(path.join(dir, 'data'));
  fs.writeFileSync(path.join(dir, 'data', 'work-lastmod.json'), JSON.stringify({
    entries: {
      '/works/fns-233/': '2026-11-29T07:03:29.000Z',
      'HUBLK-081': '2026-11-29T07:03:29.000Z',
    },
  }));
  const map = loadCommittedLastmodMap(dir);
  assert.equal(map.get('/works/fns-233/'), '2026-11-29T07:03:29.000Z');
  assert.equal(map.get('/works/hublk-081/'), '2026-11-29T07:03:29.000Z');
  fs.rmSync(dir, {recursive: true, force: true});
});


test('committed lastmod map matches git history when history is usable', async () => {
  const {readFileSync, existsSync} = await import('node:fs');
  const {resolve} = await import('node:path');
  const gitMap = loadGitLastmodMap();
  if (!gitMapIsUsable(gitMap)) return;
  if (!existsSync('data/work-lastmod.json')) {
    assert.fail('data/work-lastmod.json is missing; run npm run lastmod:refresh');
  }
  const {isExcluded} = await import('../src/lib/exclusions.mjs');
  const registry = JSON.parse(readFileSync(resolve('data/movie-registry.json'), 'utf8'));
  const expected = buildWorkLastmodMap({
    records: registry.records,
    isExcluded,
    gitMap,
    committedMap: new Map(),
  });
  const committed = JSON.parse(readFileSync('data/work-lastmod.json', 'utf8')).entries;
  const missing = [];
  const different = [];
  for (const [path, iso] of expected) {
    if (!(path in committed)) missing.push(path);
    else if (committed[path] !== iso) different.push(path + ': committed ' + committed[path] + ' != ' + iso);
  }
  assert.equal(missing.length, 0, 'missing lastmod entries (run npm run lastmod:refresh): ' + missing.slice(0, 8).join(', '));
  assert.equal(different.length, 0, 'stale lastmod entries (run npm run lastmod:refresh): ' + different.slice(0, 8).join('; '));
});
