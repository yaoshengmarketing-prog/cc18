import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, readFile, rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {EventEmitter} from 'node:events';
import {D1RestQueueStore, FileQueueStore} from '../scripts/queue/store.mjs';
import {publishFailureDisposition, classifyValidationFailure} from '../scripts/publish/lib/work-failure.mjs';
import {disambiguateNewWorkTitle, duplicatePageTitles, readPageTitleIndex} from '../scripts/seo/page-title-preflight.mjs';
import {mkdir, writeFile} from 'node:fs/promises';
import {excludedIds} from '../src/lib/exclusions.mjs';
import {bindSql, WranglerQueueStore} from '../scripts/editorial/lib/wrangler-queue-store.mjs';
import {completeEditorialAfterCheckpoint} from '../scripts/editorial/lib/handoff-order.mjs';
import {assertSingleWorkRequest, checkpointArtifactPaths} from '../scripts/canary/isolation.mjs';
import {alreadyPublishedRequestedIds, classifyCanaryStageOutcome, isAdmittedCanaryWork, isCompletedPublishedWork, isNonBlockingMediaOutcome, isNonBlockingVideoOutcome, registryDraftIds} from '../scripts/canary/selection.mjs';

test('Wrangler retries a failed candidate SELECT once but never replays a write', async () => {
  let calls = 0;
  const spawnImpl = () => {
    const child = new EventEmitter();
    child.stdout = new EventEmitter();
    child.stderr = new EventEmitter();
    calls += 1;
    queueMicrotask(() => {
      child.stdout.emit('data', calls === 1 ? 'temporary D1 failure' : JSON.stringify([{success: true, results: [{ok: 1}]}]));
      child.emit('close', calls === 1 ? 1 : 0);
    });
    return child;
  };
  const store = new WranglerQueueStore({root: process.cwd(), spawnImpl});
  assert.deepEqual((await store.query({sql: 'SELECT 1 AS ok', params: []}))[0].results, [{ok: 1}]);
  assert.equal(calls, 2);
  calls = 0;
  await assert.rejects(store.query({sql: 'UPDATE pipeline_jobs SET status=\'leased\'', params: []}), /temporary D1 failure/u);
  assert.equal(calls, 1);
});

test('preflight admission matches the queued-work selector after the release window expires', () => {
  const job = {stage: 'editorial', discovery_run_id: 'eligible-discovery-run'};
  const movie = {classification: 'late_arrival', metadata_status: 'validated'};
  assert.equal(isAdmittedCanaryWork({movie, editorialJob: job}), true);
  assert.equal(isAdmittedCanaryWork({movie, editorialJob: {...job, discovery_run_id: null}}), false);
  assert.equal(isAdmittedCanaryWork({movie: {...movie, metadata_status: 'partial'}, editorialJob: job}), false);
  assert.equal(isAdmittedCanaryWork({movie: {...movie, classification: 'prelaunch_history'}, editorialJob: job}), false);
});

test('explicit canary may promote a Registry draft but refuses a published record', () => {
  const registry = {records: [
    {id: 'SNOS-409', review_status: 'draft'},
    {id: 'SNOS-371', review_status: 'published'},
  ]};
  assert.deepEqual(alreadyPublishedRequestedIds(registry, ['SNOS-409']), []);
  assert.deepEqual(alreadyPublishedRequestedIds(registry, ['SNOS-371']), ['SNOS-371']);
  assert.deepEqual([...registryDraftIds(registry)], ['SNOS-409']);
});

test('a duplicate dispatch only skips a fully published work', () => {
  const jobs = {editorialJob: {status: 'completed'}, publishJob: {status: 'completed'}};
  assert.equal(isCompletedPublishedWork({registryRecord: {review_status: 'published'}, ...jobs}), true);
  assert.equal(isCompletedPublishedWork({registryRecord: {review_status: 'draft'}, ...jobs}), false);
  assert.equal(isCompletedPublishedWork({registryRecord: {review_status: 'published'},
    editorialJob: {status: 'failed'}, publishJob: {status: 'completed'}}), false);
  assert.equal(isCompletedPublishedWork({registryRecord: {review_status: 'published'},
    editorialJob: {status: 'completed'}, publishJob: {status: 'leased'}}), false);
});

test('video retry or terminal failure does not block an approved article while required stages remain blocking', () => {
  assert.equal(isNonBlockingVideoOutcome({stage: 'video', status: 'retry'}), true);
  assert.equal(isNonBlockingVideoOutcome({stage: 'video', status: 'failed'}), true);
  assert.equal(isNonBlockingVideoOutcome({stage: 'video', status: 'leased'}), false);
  assert.equal(isNonBlockingVideoOutcome({stage: 'image', status: 'retry'}), false);
  assert.equal(isNonBlockingMediaOutcome({stage: 'image', status: 'retry'}), true);
  assert.equal(isNonBlockingMediaOutcome({stage: 'image', status: 'failed'}), true);
  assert.deepEqual(classifyCanaryStageOutcome({
    stage: 'image', required: false, exitCode: 1, job: {status: 'retry'},
  }), {continuePipeline: true, reportStatus: 'retry_non_blocking'});
  assert.deepEqual(classifyCanaryStageOutcome({
    stage: 'video', required: false, exitCode: 1, job: {status: 'retry'},
  }), {continuePipeline: true, reportStatus: 'retry_non_blocking'});
  assert.deepEqual(classifyCanaryStageOutcome({
    stage: 'publish', required: true, exitCode: 1, job: {status: 'retry'},
  }), {continuePipeline: false, reportStatus: 'retry'});
});

test('single-work canary protects but is not blocked by unrelated pre-existing untracked drafts', async () => {
  const source = await readFile(new URL('../scripts/canary/run.mjs', import.meta.url), 'utf8');
  const isolated = await readFile(new URL('../scripts/canary/run-isolated.mjs', import.meta.url), 'utf8');
  assert.match(source, /CC18_CANARY_ISOLATED_WORKSPACE/u);
  assert.match(source, /Isolated canary requires exactly one movie ID/u);
  assert.match(isolated, /listCanaryCandidates\(\{\s*limit: 1/u);
  assert.match(isolated, /--exclude/u);
  assert.match(isolated, /CC18_CANARY_RESULT/u);
  assert.match(isolated, /createCleanWorktree/u);
  assert.match(isolated, /CC18_CANARY_MANAGED_NODE_MODULES_LINK/u);
  assert.match(isolated, /restoreWorkCheckpoint/u);
  assert.match(isolated, /createRestoredCheckpointAuthorization/u);
  assert.match(isolated, /saveWorkCheckpoint/u);
  assert.match(isolated, /recordWorkError\('checkpoint_restore'/u);
  assert.match(isolated, /recordWorkError\('checkpoint_save'/u);
  assert.match(isolated, /work_error: workError/u);
  assert.match(source, /assertRestoredCheckpointAuthorization/u);
  assert.match(source, /CC18_CANARY_RESTORED_CHECKPOINT/u);
  assert.match(source, /protectedUntrackedPaths/u);
  assert.match(source, /assertProtectedUntrackedUnchanged/u);
  assert.match(source, /protected pre-existing untracked artifact/u);
  assert.match(source, /stage: 'image'[\s\S]*required: false/u);
  assert.match(source, /stage: 'video'[\s\S]*required: false/u);
  assert.match(source, /stage: 'publish'[\s\S]*required: true/u);
  assert.match(source, /imageGenerationEnabled \? \[\{stage: 'image'/u);
  assert.doesNotMatch(source, /Canary requires CC18_ALLOW_EDITORIAL_TRANSMISSION=YES and CC18_ALLOW_IMAGE_TRANSMISSION=YES/u);
  assert.match(source, /classifyCanaryStageOutcome/u);
  assert.doesNotMatch(source, /Canary requires a clean Git worktree/u);
});

test('production canary accepts one work and excludes generated shared projections from checkpoints', () => {
  assert.doesNotThrow(() => assertSingleWorkRequest({max: 1, requestedIds: []}));
  assert.doesNotThrow(() => assertSingleWorkRequest({max: 1, requestedIds: ['NEW-001']}));
  assert.throws(() => assertSingleWorkRequest({max: 2, requestedIds: []}), /requires --max=1/u);
  assert.throws(() => assertSingleWorkRequest({max: 1, requestedIds: ['A-001', 'B-001']}), /at most one/u);
  const paths = checkpointArtifactPaths('NEW-001');
  assert.deepEqual(paths.filter((path) => !path.includes('NEW-001') && !path.includes('new-001')), [
    'data/editorial-exclusions/auto-review.md',
    'data/movie-registry.json',
    'data/tag-candidates.json',
  ]);
  assert.equal(paths.some((path) => /movie-master|search-index/u.test(path)), false);
});

test('repairs expired leases and selects only validated editorial candidates', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'cc18-canary-'));
  try {
    const store = new FileQueueStore(join(directory, 'queue.json'));
    const now = new Date('2026-08-27T00:00:00.000Z');
    await store.upsertDiscovery({record: {id: 'NEW-001', release_date: '2026-08-26', source_url: 'https://cc18.tv/player.php?uuid=1', description: '完整'}, classification: 'eligible', runId: null, priority: 10, stages: ['editorial']});
    await store.upsertDiscovery({record: {id: 'OLD-001', release_date: '2026-08-25', source_url: 'https://cc18.tv/player.php?uuid=2', description: '完整'}, classification: 'eligible', runId: null, priority: 5, stages: ['editorial']});
    const old = await store.findJob({movieId: 'OLD-001', stage: 'editorial'});
    await store.claim({stage: 'editorial', jobId: old.id, workerId: 'dead-worker', leaseSeconds: 1, now: new Date('2026-08-26T23:00:00.000Z')});
    const health = await store.queueHealth({now});
    assert.equal(health.stale_leases.length, 1);
    const repaired = await store.repairExpiredLeases({now});
    assert.equal(repaired[0].last_error_code, 'LEASE_EXPIRED');
    const candidates = await store.listCanaryCandidates({limit: 3, now});
    assert.deepEqual(candidates.map(({movie_id}) => movie_id), ['NEW-001', 'OLD-001']);
    assert.deepEqual(await store.listCanaryCandidates({limit: 3, now, requireCompletedEditorial: true}), []);
    const newJob = await store.findJob({movieId: 'NEW-001', stage: 'editorial'});
    const claimedNew = await store.claim({stage: 'editorial', jobId: newJob.id, workerId: 'local-codex', now});
    await store.enqueueJob({movieId: 'NEW-001', stage: 'publish', now});
    await store.finishJob({jobId: claimedNew.id, workerId: 'local-codex', outcome: 'completed', now});
    assert.deepEqual((await store.listCanaryCandidates({limit: 3, now, requireCompletedEditorial: true})).map(({movie_id}) => movie_id), ['NEW-001']);
    const withoutRegistered = await store.listCanaryCandidates({limit: 3, now, excludeMovieIds: ['new-001']});
    assert.deepEqual(withoutRegistered.map(({movie_id}) => movie_id), ['OLD-001']);
  } finally {
    await rm(directory, {recursive: true, force: true});
  }
});

test('local D1 adapter binds quotes and literal question marks without changing placeholders', () => {
  assert.equal(bindSql("SELECT '?' AS literal, id FROM movies WHERE id=? AND title=?", ['MARR-014', "O'Brien"]),
    "SELECT '?' AS literal, id FROM movies WHERE id='MARR-014' AND title='O''Brien'");
  assert.throws(() => bindSql('SELECT ?', []), /parameter count mismatch/u);
  assert.throws(() => bindSql('SELECT ?', ['bad\0id']), /NUL/u);
});

test('Editorial D1 completion waits for a saved and verified GitHub checkpoint', async () => {
  const order = [];
  const result = await completeEditorialAfterCheckpoint({
    save: async () => { order.push('save'); return {saved: true, commit: 'checkpoint-sha'}; },
    verify: async (checkpoint) => { assert.equal(checkpoint.commit, 'checkpoint-sha'); order.push('restore-and-verify'); },
    finish: async () => { order.push('finish-d1'); return {status: 'completed'}; },
  });
  assert.deepEqual(order, ['save', 'restore-and-verify', 'finish-d1']);
  assert.equal(result.finished.status, 'completed');
  order.length = 0;
  await assert.rejects(() => completeEditorialAfterCheckpoint({
    save: async () => { order.push('save'); return {saved: true}; },
    verify: async () => { order.push('restore-and-verify'); throw new Error('hash mismatch'); },
    finish: async () => { order.push('finish-d1'); },
  }), /hash mismatch/u);
  assert.deepEqual(order, ['save', 'restore-and-verify']);
});

test('D1 canary selection keeps more than 95 exclusions in one bounded query parameter', async () => {
  let statement;
  const fetchImpl = async (_url, options) => {
    statement = JSON.parse(options.body);
    return {
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        errors: [],
        result: [{success: true, results: [{movie_id: 'NEXT-001'}], meta: {changes: 0}}],
      }),
    };
  };
  const store = new D1RestQueueStore({accountId: 'account', databaseId: 'database', apiToken: 'token', fetchImpl});
  const excluded = Array.from({length: 120}, (_, index) => `DONE-${String(index + 1).padStart(3, '0')}`);

  const candidates = await store.listCanaryCandidates({
    limit: 1,
    now: new Date('2026-09-04T00:00:00.000Z'),
    excludeMovieIds: excluded,
  });

  assert.deepEqual(candidates.map(({movie_id}) => movie_id), ['NEXT-001']);
  assert.match(statement.sql, /json_each\(\?\)/u);
  assert.match(statement.sql, /m\.classification='late_arrival' AND e\.discovery_run_id IS NOT NULL/u);
  assert.equal(statement.params.length, 6);
  assert.deepEqual(JSON.parse(statement.params[0]), [...excluded, ...excludedIds()]);
  assert.ok(statement.params.length <= 100);
});

test('a fresh work is selected before a failed work and completed editorial remains resumable', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'cc18-canary-resume-'));
  try {
    const store = new FileQueueStore(join(directory, 'queue.json'));
    const now = new Date('2026-09-03T00:00:00.000Z');
    for (const [id, releaseDate] of [['FAILED-001', '2026-09-03'], ['FRESH-001', '2026-09-02']]) {
      await store.upsertDiscovery({record: {id, release_date: releaseDate, source_url: `https://cc18.tv/player.php?uuid=${id}`, description: '完整'}, classification: 'eligible', runId: null, priority: 10, stages: ['editorial']});
    }
    const failedEditorial = await store.findJob({movieId: 'FAILED-001', stage: 'editorial'});
    const claimedEditorial = await store.claim({stage: 'editorial', jobId: failedEditorial.id, workerId: 'editor', now});
    await store.finishJob({jobId: claimedEditorial.id, workerId: 'editor', outcome: 'completed', now});
    const failedPublish = await store.enqueueJob({movieId: 'FAILED-001', stage: 'publish', now});
    const claimedPublish = await store.claim({stage: 'publish', jobId: failedPublish.id, workerId: 'publisher', now});
    await store.finishJob({jobId: claimedPublish.id, workerId: 'publisher', outcome: 'failed', errorCode: 'PUBLISH_GIT_FAILED', now});

    const first = await store.listCanaryCandidates({limit: 1, now});
    assert.equal(first[0].movie_id, 'FRESH-001');
    const second = await store.listCanaryCandidates({limit: 1, now, excludeMovieIds: ['FRESH-001']});
    assert.equal(second[0].movie_id, 'FAILED-001');
    assert.equal(second[0].resume_rank, 2);
    const reopened = await store.requeueFailedPublish({jobId: failedPublish.id, now});
    assert.equal(reopened.status, 'queued');
    assert.equal(reopened.attempt, 0);
  } finally {
    await rm(directory, {recursive: true, force: true});
  }
});

test('two consecutive owned publication failures persist and remove that work from the next drain', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'publish-quarantine-'));
  const bad = 'TEST-001';
  const good = 'TEST-002';
  const when = new Date('2026-12-01T00:00:00Z');
  try {
    const file = join(directory, 'queue.json');
    let store = new FileQueueStore(file);
    for (const [id, releaseDate] of [[bad, '2026-11-30'], [good, '2026-11-29']]) {
      await store.upsertDiscovery({record: {id, release_date: releaseDate, source_url: 'https://cc18.tv/?uuid=' + id, description: 'fixture'},
        classification: 'eligible', runId: null, priority: 1, stages: ['editorial']});
      const job = await store.findJob({movieId: id, stage: 'editorial'});
      await store.claim({stage: 'editorial', jobId: job.id, workerId: 'editor'});
      await store.finishJob({jobId: job.id, workerId: 'editor', outcome: 'completed'});
      await store.enqueueJob({movieId: id, stage: 'publish'});
    }
    const job = await store.findJob({movieId: bad, stage: 'publish'});
    const failure = {workFailure: {code: 'CONTENT_VALIDATION'}};
    for (const expected of ['retry', 'blocked']) {
      store = new FileQueueStore(file);
      const lease = await store.claim({stage: 'publish', jobId: job.id, workerId: 'publisher', now: when});
      const disposition = publishFailureDisposition(lease, failure);
      assert.equal(disposition.outcome, expected);
      await store.finishJob({jobId: lease.id, workerId: 'publisher', retryAt: when.toISOString(), now: when, ...disposition});
    }
    const candidates = await store.listCanaryCandidates({now: when, requireCompletedEditorial: true});
    assert.deepEqual(candidates.map(({movie_id}) => movie_id), [good]);
    const blocked = await store.findJob({movieId: bad, stage: 'publish'});
    const released = await store.requeueBlocked({jobId: blocked.id, allowedErrorCodes: [blocked.last_error_code], resetAttempts: true});
    assert.equal(released.attempt, 0);
    assert.equal(released.last_error_code, null);
  } finally {
    await rm(directory, {recursive: true, force: true});
  }
});

test('validation attribution rejects foreign, mixed and truncated content diagnostics', () => {
  const diagnostic = (ids, count = ids.length) => [
    JSON.stringify({event: 'content_validation_summary', blocker_counts: {MISMATCH: count}}),
    JSON.stringify({event: 'content_validation_blockers', blockers: ids.map((id) => ({id, code: 'MISMATCH'}))}, null, 2),
  ].join('\n');
  const classify = (ids, count) => classifyValidationFailure(['validate-content.mjs'], diagnostic(ids, count), 'TEST-001');
  assert.deepEqual(classify(['TEST-001']), {code: 'CONTENT_VALIDATION', message: 'MISMATCH'});
  assert.equal(classify(['OTHER-001']), null);
  assert.equal(classify(['TEST-001', 'OTHER-001']), null);
  assert.equal(classify(['TEST-001'], 2), null);
  assert.deepEqual(publishFailureDisposition({attempt: 2, max_attempts: 5, last_error_code: 'PUBLISH_WORK:CONTENT_VALIDATION'},
    {code: 'PUBLISH_GIT_FAILED'}), {outcome: 'retry', errorCode: 'PUBLISH_GIT_FAILED'});
});

test('title preflight reports rendered paths across works, tags, series and performer routes', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'publication-titles-'));
  try {
    const fixture = [['works/test-001', 'Listed &amp; reviewed'], ['tags/source-1', 'Listed &#38; reviewed'],
      ['series/fixture', 'Unique series'], ['actresses/fixture', 'Listed &amp; reviewed']];
    for (const [route, title] of fixture) {
      await mkdir(join(directory, route), {recursive: true});
      await writeFile(join(directory, route, 'index.html'), '<title>' + title + '</title>');
    }
    const titles = await readPageTitleIndex(directory);
    titles.set('Generic｜JAV 影格', ['/series/fixture/']);
    assert.equal(disambiguateNewWorkTitle('Generic', 'TEST-001', titles), 'TEST-001｜Generic');
    const collisions = await duplicatePageTitles(directory);
    assert.deepEqual(collisions, [{title: 'Listed & reviewed', paths: ['/actresses/fixture/', '/tags/source-1/', '/works/test-001/']}]);
    const report = (value) => 'CC18_DUPLICATE_PAGE_TITLES=' + JSON.stringify(value);
    assert.equal(classifyValidationFailure(['astro-build.mjs'], report(collisions), 'TEST-001').code, 'PAGE_TITLE_COLLISION');
    assert.equal(classifyValidationFailure(['astro-build.mjs'], report(collisions), 'OTHER-001'), null);
  } finally {
    await rm(directory, {recursive: true, force: true});
  }
});
