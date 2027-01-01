import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {holdPublishForRepair} from '../scripts/publish/lib/hold-publish-for-repair.mjs';
import {frontmatterValue, releaseIdFromHtml, selectPublishChanges, unexpectedPublishPaths, verifyLiveRelease, verifyPublicMedia} from '../scripts/publish/lib/publisher.mjs';

const releaseId = 'a'.repeat(64);
const coverPath = 'data/cover-comparison-verified.json';

test('publisher refuses a commit for excluded work', () => {
  assert.throws(() => selectPublishChanges({movieId: 'DSOD-093', trackedPaths: ['content/reviews/DSOD-093.md']}), /excluded work/);
});

test('publisher permits only files belonging to one work plus the shared registry', () => {
  assert.deepEqual(unexpectedPublishPaths([
    'content/reviews/SDAB-358.md',
    'data/movie-registry.json',
    'data/source-records/SDAB-358.json',
    'data/review-quality/SDAB-358-automated.json',
    'data/tag-candidates.json',
    'video/examples/sdab-358.json',
  ], 'SDAB-358'), []);
  assert.deepEqual(unexpectedPublishPaths(['README.md', 'content/reviews/OTHER-1.md'], 'SDAB-358'), ['README.md', 'content/reviews/OTHER-1.md']);
});

test('publisher commits one work and its generated projections while ignoring pre-existing untracked drafts', () => {
  const result = selectPublishChanges({
    movieId: 'TEST-001',
    trackedPaths: ['data/movie-registry.json', 'data/movie-master/index.json', 'data/search-index-v1.json', 'data/localization/pending-actress-names.json'],
    untrackedPaths: [
      'content/reviews/TEST-001.md',
      'data/movie-master/test-001.json',
      'content/reviews/UNRELATED-002.md',
      'data/source-records/UNRELATED-002.json',
    ],
  });
  assert.deepEqual(result.selected, [
    'content/reviews/TEST-001.md',
    'data/localization/pending-actress-names.json',
    'data/movie-master/index.json',
    'data/movie-master/test-001.json',
    'data/movie-registry.json',
    'data/search-index-v1.json',
  ]);
  assert.deepEqual(result.ignoredUntracked, [
    'content/reviews/UNRELATED-002.md',
    'data/source-records/UNRELATED-002.json',
  ]);
  assert.throws(() => selectPublishChanges({movieId: 'TEST-001', trackedPaths: ['README.md']}), /unrelated tracked changes/);
});

test('publisher stages the shared cover file only after generating verified appends', () => {
  const paths = {movieId: 'TEST-001', trackedPaths: [coverPath]};
  assert.throws(() => selectPublishChanges(paths), /unrelated tracked changes/);
  assert.deepEqual(selectPublishChanges({...paths, syncedCoverRatings: true}).selected, [coverPath]);
});

test('publisher builds exact first-publish projections before validation and commit', async () => {
  const source = await import('node:fs/promises').then(({readFile}) => readFile(new URL('../scripts/publish/process-d1-one.mjs', import.meta.url), 'utf8'));
  const masterWrite = source.indexOf("'scripts/build-movie-master.mjs'), '--write', `--include-work=${movieId}`");
  const astroBuild = source.indexOf("'scripts/astro-build.mjs')");
  const masterCheck = source.indexOf("'scripts/build-movie-master.mjs'), '--check', `--include-work=${movieId}`");
  const searchCheck = source.indexOf('scripts/build-search-index.mjs');
  const movieCards = source.indexOf('validate-movie-master-preview.mjs');
  const encyclopedia = source.indexOf('validate-performer-encyclopedia-postbuild.mjs');
  const catalogTest = source.indexOf('tests/catalog-search-v1.test.mjs');
  const localizationTest = source.indexOf('tests/performer-encyclopedia.test.mjs');
  const officialFacts = source.indexOf('tests/body-runtime-alignment.test.mjs');
  const presentationTest = source.indexOf('tests/search-content-presentation-complete.test.mjs');
  const gitAdd = source.indexOf("await run('git', ['add'");
  assert.ok(masterWrite >= 0 && masterWrite < astroBuild);
  assert.ok(astroBuild < masterCheck && masterCheck < gitAdd);
  assert.ok(searchCheck > masterCheck && searchCheck < gitAdd);
  assert.ok(movieCards > searchCheck && movieCards < gitAdd);
  assert.ok(encyclopedia > movieCards && encyclopedia < gitAdd);
  assert.ok(catalogTest > encyclopedia && catalogTest < gitAdd);
  assert.ok(localizationTest > catalogTest && localizationTest < gitAdd);
  assert.ok(officialFacts > localizationTest && officialFacts < gitAdd);
  assert.ok(presentationTest > officialFacts && presentationTest < gitAdd);
  assert.match(source, /job\?\.status === 'failed'[\s\S]*requeueFailedPublish/u);
  assert.match(source, /holdPublishForRepair/);
  assert.match(source, /publishedToMain/);
});

test('publisher reads bounded frontmatter and release metadata', () => {
  assert.equal(frontmatterValue('---\nvideoUrl: /media/work.mp4\n---\nbody', 'videoUrl'), '/media/work.mp4');
  assert.equal(releaseIdFromHtml(`<meta name="cc18-release-id" content="${releaseId}">`), releaseId);
});

test('live release requires the exact review hash and requested video at the work URL', async () => {
  const fetchImpl = async () => new Response(`<meta name="cc18-release-id" content="${releaseId}"><video src="/media/work.mp4"></video>`);
  assert.deepEqual(await verifyLiveRelease({fetchImpl, pageUrl: 'https://cc18.pages.dev/works/sdab-358/', releaseId, videoPath: '/media/work.mp4'}), {ready: true, reason: null});
  const mismatch = await verifyLiveRelease({fetchImpl, pageUrl: 'https://cc18.pages.dev/works/sdab-358/', releaseId: 'b'.repeat(64), videoPath: '/media/work.mp4'});
  assert.equal(mismatch.ready, false);
  assert.equal(mismatch.reason, 'release_id_mismatch');
});

test('public video verification requires mp4 and byte ranges', async () => {
  const fetchImpl = async () => new Response(null, {headers: {'content-type': 'video/mp4', 'accept-ranges': 'bytes'}});
  await verifyPublicMedia({fetchImpl, baseUrl: 'https://cc18.pages.dev', path: '/media/work.mp4', kind: 'video'});
  await assert.rejects(
    verifyPublicMedia({fetchImpl: async () => new Response(null, {headers: {'content-type': 'text/plain'}}), baseUrl: 'https://cc18.pages.dev', path: '/media/work.mp4', kind: 'video'}),
    /not video\/mp4/,
  );
});

test('holdPublishForRepair sends a work back to draft without deleting files or shrinking body CJK', () => {
  const root = mkdtempSync(join(tmpdir(), 'cc18-hold-'));
  try {
    mkdirSync(join(root, 'content/reviews'), {recursive: true});
    mkdirSync(join(root, 'data/review-quality'), {recursive: true});
    mkdirSync(join(root, 'data'), {recursive: true});
    const body = '這是一段測試正文，用來確認漢字不會被減少。';
    const markdown = `---\ntitle: 測試片名\nseoTitle: 測試片名\nsocialTitle: 測試片名\nstatus: published\npublishedAt: 2026-12-03T00:00:00.000Z\n---\n# 測試片名\n\n${body}\n`;
    writeFileSync(join(root, 'content/reviews/TEST-001.md'), markdown);
    writeFileSync(join(root, 'data/review-quality/TEST-001.json'), JSON.stringify({approved_for_publish: true, review_sha256: 'old'}, null, 2) + '\n');
    writeFileSync(join(root, 'data/movie-registry.json'), JSON.stringify({records: [{id: 'TEST-001', review_status: 'published', published_at: '2026-12-03T00:00:00.000Z'}]}, null, 2) + '\n');

    const result = holdPublishForRepair({root, movieId: 'TEST-001', reason: 'movie-cards postbuild failed'});
    assert.equal(result.held, true);
    const nextMarkdown = readFileSync(join(root, 'content/reviews/TEST-001.md'), 'utf8');
    assert.match(nextMarkdown, /^status: draft/m);
    assert.match(nextMarkdown, /^title: 測試片名/m);
    assert.match(nextMarkdown, /^# 測試片名/m);
    assert.match(nextMarkdown, /這是一段測試正文，用來確認漢字不會被減少。/);
    assert.match(nextMarkdown, /^publishedAt: 2026-12-03T00:00:00.000Z/m);
    const quality = JSON.parse(readFileSync(join(root, 'data/review-quality/TEST-001.json'), 'utf8'));
    assert.equal(quality.approved_for_publish, false);
    const registry = JSON.parse(readFileSync(join(root, 'data/movie-registry.json'), 'utf8'));
    assert.equal(registry.records[0].review_status, 'draft');
    assert.equal(registry.records[0].published_at, '2026-12-03T00:00:00.000Z');
  } finally {
    rmSync(root, {recursive: true, force: true});
  }
});
