import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {recordCoverRating} from '../scripts/editorial/record-cover-rating.mjs';
import {validateCoverRating} from '../src/lib/cover-rating-policy.mjs';
import {readScheduledCoverRating} from '../src/lib/scheduled-cover-ratings.mjs';
import {syncVerifiedCoverRatings} from '../scripts/publish/lib/verified-cover-ratings.mjs';
import {checkpointArtifactPaths} from '../scripts/canary/isolation.mjs';
import {allowedPublishPaths} from '../scripts/publish/lib/publisher.mjs';

const root = join(import.meta.dirname, '..');
const dir = join(root, 'docs/ops/schedule-prompts');
const required = ['hourly.txt', 'backfill.txt', 'oldfix.txt', 'editorial.txt'];
const sentence = '開工先讀 docs/ops/data-collection-rules.md，新作品與舊頁修補都要照它補欄位';

test('the four schedule prompt templates tell Codex and Claude Code to read the data-collection rules', () => {
  const names = readdirSync(dir);
  for (const name of required) {
    assert.ok(names.includes(name), 'missing template ' + name);
    const text = readFileSync(join(dir, name), 'utf8');
    assert.match(text, /docs\/ops\/data-collection-rules\.md/);
    assert.ok(text.includes(sentence), name + ' must include the required reading sentence');
  }
  const agents = readFileSync(join(root, 'AGENTS.md'), 'utf8');
  assert.match(agents, /docs\/ops\/data-collection-rules\.md/);
  assert.match(agents, /開工前必讀/);
});

const id = 'EXAMPLE-001';
const cid = 'example00001';
const checked_at = '2026-12-29';
const source = 'https://video.dmm.co.jp/av/content/?id=' + cid;
const image = 'https://awsimgsrc.dmm.co.jp/pics_dig/digital/video/' + cid + '/' + cid;
const facts = {
  id, schema_version: 1, checked_at, fetch_status: 'read', title_ja: 'Fixture',
  sources: [{url: source, label: 'FANZA', checked_at}],
  performers_ja: ['Fixture performer'], dates: [], runtimes: [], director: null,
  director_status: 'unlisted', series: null, series_status: 'unlisted', catalog_codes: [], pending: ['dates', 'runtimes'],
};
const entry = {
  source, source_label: 'FANZA', checked_at, version: '配信版 example00001',
  cover: image + 'pl.jpg', samples: [image + 'jp-1.jpg', image + 'jp-2.jpg'],
  score: 54, scores: {facial_features: 18, face_shape: 10, skin: 9, makeup: 7, body_lines: 10},
  conclusion: '封面下顎明顯修尖，眼型仍相近。', tags: ['臉修尖'],
  performer: 'Fixture performer',
  adults: [{name: 'Fixture performer', source: 'https://studio.example/performer', evidence: 'Fixture adult at release', confirmed_at_release: true}],
  verified_non_explicit: true, verified_same_version: true,
};

test('all schedule templates use the central rating and skip rules', () => {
  for (const name of required) {
    const text = readFileSync(join(dir, name), 'utf8');
    assert.match(text, /docs\/ops\/cover-rating-rules\.md/);
    assert.match(text, /五官輪廓 30、臉型 20、膚質美白與磨皮 20、妝感與睫毛 15、身材線條 15/);
    assert.doesNotMatch(text, /打光只有在|指出髮型|造型或打光差異/);
  }
});

test('new cover scores require a single official product version, confirmed adults, and face/body evidence', () => {
  assert.equal(validateCoverRating(entry, facts).score, 54);
  for (const changes of [
    {score: 55},
    {scores: {...entry.scores, skin: 21}, score: 66},
    {tags: ['色調偏暖']},
    {conclusion: '封面造型和燈光不同。'},
    {adults: []},
    {verified_non_explicit: false},
    {verified_same_version: false},
    {source: 'https://studio.example/other-product'},
    {samples: [entry.samples[0]]},
    {samples: [entry.samples[0], image + 'js-1.jpg']},
    {samples: [entry.samples[0], entry.samples[1].replaceAll(cid, 'other00001')]},
  ]) {
    assert.throws(() => validateCoverRating({...entry, ...changes}, facts), {code: 'INVALID_COVER_RATING'});
  }
});

test('rated works travel through the existing work-specific artifact and are append-only on retry', (t) => {
  const fixture = mkdtempSync(join(tmpdir(), 'cc18-cover-rating-'));
  t.after(() => rmSync(fixture, {recursive: true, force: true}));
  for (const folder of ['official-facts', 'source-records']) {
    mkdirSync(join(fixture, 'data', folder), {recursive: true});
  }
  const shared = join(fixture, 'data', 'cover-comparison-verified.json');
  writeFileSync(shared, JSON.stringify({'EXAMPLE-003': entry}));
  function prepare(movieId) {
    const path = join(fixture, 'data', 'official-facts', movieId + '.json');
    writeFileSync(path, JSON.stringify({...facts, id: movieId}));
    writeFileSync(join(fixture, 'data', 'source-records', movieId + '.json'), JSON.stringify({id: movieId}));
    return path;
  }
  const path = prepare(id);
  const unrelated = prepare('EXAMPLE-002');
  const protectedPath = prepare('WAAA-699');
  const otherBefore = readFileSync(unrelated, 'utf8');
  const protectedBefore = readFileSync(protectedPath, 'utf8');
  const sharedBefore = readFileSync(shared, 'utf8');
  const original = JSON.parse(readFileSync(path, 'utf8'));
  assert.equal(readScheduledCoverRating(id, fixture), null);
  assert.equal(recordCoverRating({root: fixture, movieId: id, entry}), 'recorded');
  const written = readFileSync(path, 'utf8');
  assert.deepEqual(JSON.parse(written), {...original, cover_comparison: entry});
  assert.equal(recordCoverRating({root: fixture, movieId: id, entry: {...entry, score: 0}}), 'already_rated');
  assert.equal(recordCoverRating({root: fixture, movieId: 'WAAA-699', entry}), 'protected_or_ineligible');
  assert.equal(recordCoverRating({root: fixture, movieId: 'EXAMPLE-003', entry}), 'already_rated');
  assert.equal(readFileSync(path, 'utf8'), written);
  assert.equal(readFileSync(unrelated, 'utf8'), otherBefore);
  assert.equal(readFileSync(protectedPath, 'utf8'), protectedBefore);
  assert.equal(readFileSync(shared, 'utf8'), sharedBefore);
  const rating = readScheduledCoverRating(id, fixture);
  assert.equal(rating.score, 54);
  assert.equal(rating.adults, undefined);
  assert.ok(checkpointArtifactPaths(id).includes(`data/official-facts/${id}.json`));
  assert.ok(allowedPublishPaths(id).has(`data/official-facts/${id}.json`));
  assert.ok(!allowedPublishPaths(id).has('data/cover-comparison-verified.json'));

  const oldfixId = 'EXAMPLE-004';
  prepare(oldfixId);
  assert.equal(recordCoverRating({root: fixture, movieId: oldfixId, entry}), 'recorded');
  const records = [
    {id, review_status: 'published'},
    {id: oldfixId, review_status: 'published'},
    {id: 'EXAMPLE-003', review_status: 'published'},
    {id: 'EXAMPLE-002', review_status: 'draft'},
  ];
  const args = {root: fixture, baseline: sharedBefore, records};
  assert.deepEqual(syncVerifiedCoverRatings(args), [id, oldfixId]);
  const after = readFileSync(shared, 'utf8');
  const published = JSON.parse(after);
  assert.deepEqual(published['EXAMPLE-003'], entry);
  assert.equal(published[id].score, 54);
  assert.equal(published[oldfixId].score, 54);
  assert(!Object.hasOwn(published, 'EXAMPLE-002'));
  assert.deepEqual(syncVerifiedCoverRatings(args), [id, oldfixId]);
  assert.equal(readFileSync(shared, 'utf8'), after);
  assert.deepEqual(syncVerifiedCoverRatings({...args, baseline: after}), []);
  writeFileSync(shared, after.replace('"score":54', '"score":99'));
  assert.throws(() => syncVerifiedCoverRatings(args), /unrelated changes/);
});
