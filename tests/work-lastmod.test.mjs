import assert from 'node:assert/strict';
import test from 'node:test';
import {
  parseFrontmatterDates,
  parseGitNameOnlyLog,
  pickWorkLastmod,
  lastmodForWork,
  buildWorkLastmodMap,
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
