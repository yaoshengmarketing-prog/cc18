import {createHash, randomUUID} from 'node:crypto';
import {hostname} from 'node:os';
import {existsSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {relative, resolve} from 'node:path';
import {spawn, spawnSync} from 'node:child_process';
import {queueStoreFromEnvironment} from '../queue/store.mjs';
import {isExcluded} from '../../src/lib/exclusions.mjs';
import {workCanonicalUrl} from '../../src/lib/work-url.mjs';
import {frontmatterValue, selectPublishChanges, verifyLiveRelease, verifyPublicMedia} from './lib/publisher.mjs';
import {createCleanWorktree, removeCleanWorktree} from '../canary/isolation.mjs';
import {classifyValidationFailure, publishFailureDisposition, PUBLISH_FAILURE_RESULT, WORK_FAILURE_PREFIX} from './lib/work-failure.mjs';
import {holdPublishForRepair} from './lib/hold-publish-for-repair.mjs';
import {publishCommitDate, writePublishLastmod, WORK_LASTMOD_PATH} from './lib/publish-lastmod.mjs';
import {syncVerifiedCoverRatings, VERIFIED_COVER_PATH} from './lib/verified-cover-ratings.mjs';

const requestedMovieId = process.argv[2]?.trim().toUpperCase() ?? null;
if (requestedMovieId && !/^[A-Z0-9]+(?:-[A-Z0-9]+)+$/.test(requestedMovieId)) throw new Error('Usage: npm run publish:d1:process-one -- [MOVIE-ID]');
if (requestedMovieId && isExcluded(requestedMovieId)) {
  console.log(JSON.stringify({movie_id: requestedMovieId, status: 'cancelled', reason: 'excluded'}));
  process.exit(0);
}
const root = resolve(import.meta.dirname, '..', '..');
const pipeline = JSON.parse(await readFile(resolve(root, 'config/pipeline.json'), 'utf8'));
const baseUrl = pipeline.publishing.base_url;
const store = queueStoreFromEnvironment({mode: 'd1'});
let job = requestedMovieId ? await store.findJob({movieId: requestedMovieId, stage: 'publish'}) : null;
if (requestedMovieId && !job) job = await store.enqueueJob({movieId: requestedMovieId, stage: 'publish'});
if (requestedMovieId && job?.status === 'completed') {
  console.log(JSON.stringify({movie_id: requestedMovieId, publish_job_id: job.id, status: 'already_completed'}, null, 2));
  process.exit(0);
}
if (requestedMovieId && job?.status === 'retry') {
  job = await store.requeueRetry({
    jobId: job.id,
    allowedErrorCodes: ['PUBLISH_VALIDATION_FAILED', 'PUBLISH_DIRTY_WORKTREE', 'PUBLISH_GIT_FAILED', 'PUBLISH_MEDIA_UNAVAILABLE', 'PUBLISH_MEDIA_INVALID', 'PUBLISH_DEPLOY_TIMEOUT'],
  }) ?? job;
}
if (requestedMovieId && job?.status === 'failed') {
  job = await store.requeueFailedPublish({jobId: job.id, preserveErrorCode: job.last_error_code?.startsWith(WORK_FAILURE_PREFIX)}) ?? job;
}
const workerId = `publisher-${hostname()}-${process.pid}-${randomUUID().slice(0, 8)}`;
const claimed = await store.claim({stage: 'publish', jobId: job?.id ?? null, workerId, leaseSeconds: pipeline.queue.lease_seconds});
if (!claimed) {
  console.log(JSON.stringify({event: 'publish_queue_empty', stage: 'publish'}));
  process.exit(0);
}

const movieId = claimed.movie_id;
if (isExcluded(movieId)) {
  await store.finishJob({jobId: claimed.id, workerId, outcome: 'cancelled', errorCode: 'excluded'});
  process.exit(0);
}
const slug = movieId.toLowerCase();
const runCheck = (args, cwd) => new Promise((resolveCheck, rejectCheck) => {
  const child = spawn(process.execPath, args, {cwd, stdio: ['ignore', 'pipe', 'pipe']});
  let stdout = '';
  let stderr = '';
  child.stdout.setEncoding('utf8');
  child.stderr.setEncoding('utf8');
  child.stdout.on('data', (chunk) => {
    process.stdout.write(chunk);
    stdout = (stdout + chunk).slice(-2_000_000);
  });
  child.stderr.on('data', (chunk) => {
    process.stderr.write(chunk);
    stderr = (stderr + chunk).slice(-2_000_000);
  });
  child.once('error', rejectCheck);
  child.once('close', (code) => resolveCheck({code, output: stdout + '\n' + stderr}));
});

const run = async (command, args, env = {}) => {
  if (command !== process.execPath) {
    return new Promise((resolveRun, rejectRun) => {
      const child = spawn(command, args, {cwd: root, stdio: 'inherit', env: {...process.env, ...env}});
      child.once('error', (error) => rejectRun(Object.assign(error, {code: 'PUBLISH_GIT_FAILED'})));
      child.once('close', (code) => code === 0 ? resolveRun() : rejectRun(Object.assign(new Error(command + ' exited with ' + code), {code: 'PUBLISH_GIT_FAILED'})));
    });
  }
  const check = await runCheck(args, root);
  if (check.code === 0) return;
  const error = Object.assign(new Error(args.join(' ') + ' exited with ' + check.code), {code: 'PUBLISH_VALIDATION_FAILED'});
  const candidate = check.code === 1 ? classifyValidationFailure(args, check.output, movieId) : null;
  if (candidate) {
    // Rerun the same check against the exact commit under the candidate files.
    const baseline = await createCleanWorktree({repositoryRoot: root, baseRef: 'HEAD'});
    try {
      const baselineArgs = args.map((arg) => arg.startsWith(root) ? resolve(baseline.workspaceRoot, relative(root, arg)) : arg);
      if ((await runCheck(baselineArgs, baseline.workspaceRoot)).code === 0) error.workFailure = candidate;
    } finally {
      await removeCleanWorktree({repositoryRoot: root, ...baseline});
    }
  }
  throw error;
};
const captureGitOutput = (args) => {
  const result = spawnSync('git', args, {cwd: root, encoding: 'utf8'});
  if (result.status !== 0) throw Object.assign(new Error(result.stderr || `git ${args.join(' ')} failed`), {code: 'PUBLISH_GIT_FAILED'});
  return result.stdout;
};
const capture = (args) => captureGitOutput(args).trim();
const changedPaths = () => ({
  trackedPaths: [...new Set([
    ...capture(['diff', '--name-only']).split(/\r?\n/),
    ...capture(['diff', '--cached', '--name-only']).split(/\r?\n/),
  ].filter(Boolean))],
  untrackedPaths: capture(['ls-files', '--others', '--exclude-standard']).split(/\r?\n/).filter(Boolean),
});
const delay = (milliseconds) => new Promise((resolveDelay) => setTimeout(resolveDelay, milliseconds));
const sha256 = (value) => createHash('sha256').update(value).digest('hex');

let publishedToMain = false;
try {
  const reviewPath = resolve(root, `content/reviews/${movieId}.md`);
  const qualityPath = resolve(root, `data/review-quality/${movieId}.json`);
  const [review, quality, registry] = await Promise.all([
    readFile(reviewPath, 'utf8'),
    readFile(qualityPath, 'utf8').then(JSON.parse),
    readFile(resolve(root, 'data/movie-registry.json'), 'utf8').then(JSON.parse),
  ]);
  const record = registry.records.find(({id}) => id === movieId);
  if (frontmatterValue(review, 'status') !== 'published' || record?.review_status !== 'published') {
    throw Object.assign(new Error(`${movieId}: review is not approved for publication`), {code: 'PUBLISH_VALIDATION_FAILED', workFailure: {code: 'REVIEW_NOT_APPROVED', message: 'Review is not approved for publication'}});
  }
  if (!quality.approved_for_publish || quality.review_sha256 !== sha256(review)) {
    throw Object.assign(new Error(`${movieId}: quality approval or content hash is stale`), {code: 'PUBLISH_VALIDATION_FAILED', workFailure: {code: 'STALE_APPROVAL', message: 'Quality approval or content hash is stale'}});
  }
  const addedCoverIds = syncVerifiedCoverRatings({
    root, baseline: captureGitOutput(['show', 'HEAD:' + VERIFIED_COVER_PATH]), records: registry.records,
  });
  if (addedCoverIds.length > 0) {
    console.log(JSON.stringify({event: 'cover_ratings_appended', movie_ids: addedCoverIds}));
  }
  await run(process.execPath, [resolve(root, 'scripts/validate-registry.mjs')]);
  await run(process.execPath, [resolve(root, 'scripts/validate-content.mjs')]);
  await run(process.execPath, [resolve(root, 'scripts/build-movie-master.mjs'), '--write', `--include-work=${movieId}`]);
  await run(process.execPath, [resolve(root, 'scripts/astro-build.mjs')]);
  await run(process.execPath, [resolve(root, 'scripts/build-movie-master.mjs'), '--check', `--include-work=${movieId}`]);
  await run(process.execPath, [resolve(root, 'scripts/build-search-index.mjs'), '--check']);
  // These are the checks GitHub CI runs after a PR build. Main publishes do not
  // start that workflow, so run them here and refuse to push if any fail.
  await run(process.execPath, [resolve(root, 'scripts/validate-evidence-notice-postbuild.mjs')]);
  await run(process.execPath, [resolve(root, 'scripts/validate-movie-master-preview.mjs')]);
  await run(process.execPath, [resolve(root, 'scripts/validate-search-postbuild.mjs')]);
  await run(process.execPath, [resolve(root, 'scripts/validate-exclusions-postbuild.mjs')]);
  await run(process.execPath, [resolve(root, 'scripts/validate-performer-encyclopedia-postbuild.mjs')]);
  await run(process.execPath, [resolve(root, 'scripts/validate-approved-performer-names.mjs')]);
  await run(process.execPath, ['--test', resolve(root, 'tests/catalog-search-v1.test.mjs')]);
  await run(process.execPath, ['--test', resolve(root, 'tests/performer-localization.test.mjs'), resolve(root, 'tests/performer-catalog.test.mjs'), resolve(root, 'tests/performer-encyclopedia.test.mjs'), resolve(root, 'tests/encyclopedia-work-count-guard.test.mjs')]);
  // 2026-12-05：整點發布直接推 main，CI 是發布後才跑。JUY-845、MIKR-055 因同一句混寫 DVD 與 FANZA 片長，讓 official-facts:test 在 main 上變紅，OldFix 連續數輪出不了貨。發布前必須跑這組全站檢查（與 npm run official-facts:test 相同）。
  await run(process.execPath, ['--test', '--test-reporter=tap', resolve(root, 'tests/official-facts.test.mjs'), resolve(root, 'tests/official-series.test.mjs'), resolve(root, 'tests/body-runtime-alignment.test.mjs'), resolve(root, 'tests/refresh-facts-decision.test.mjs'), resolve(root, 'tests/source-date-type-inference.test.mjs'), resolve(root, 'tests/fanza-cid-candidates.test.mjs'), resolve(root, 'tests/official-facts-performer-concat.test.mjs')]);
  await run(process.execPath, ['--test', resolve(root, 'tests/search-content-presentation-complete.test.mjs')]);

  const heroPath = frontmatterValue(review, 'heroUrl');
  const videoPath = frontmatterValue(review, 'videoUrl');
  if (heroPath?.startsWith('/media/')) await verifyPublicMedia({baseUrl, path: heroPath, kind: 'image'});
  if (videoPath) await verifyPublicMedia({baseUrl, path: videoPath, kind: 'video'});

  let publicationChanges;
  try {
    publicationChanges = selectPublishChanges({...changedPaths(), movieId, syncedCoverRatings: addedCoverIds.length > 0});
  } catch (error) {
    throw Object.assign(error, {code: 'PUBLISH_DIRTY_WORKTREE'});
  }
  const changes = publicationChanges.selected;
  const origin = capture(['remote', 'get-url', 'origin']);
  if (!/github\.com[/:]yaoshengmarketing-prog\/cc18(?:\.git)?$/i.test(origin)) {
    throw Object.assign(new Error(`Unexpected git origin: ${origin}`), {code: 'PUBLISH_GIT_FAILED'});
  }
  let commit = capture(['rev-parse', 'HEAD']);
  if (changes.length) {
    // Stamp lastmod inside the same commit, pinned to that commit's date, so main stays green.
    const committedAt = publishCommitDate();
    try {
      writePublishLastmod({cwd: root, isExcluded, changedPaths: changes, committedAt});
    } catch (error) {
      throw Object.assign(error, {code: error.code ?? 'PUBLISH_VALIDATION_FAILED'});
    }
    const existing = [...new Set([...changes, WORK_LASTMOD_PATH])].filter((path) => existsSync(resolve(root, path)));
    await run('git', ['add', '--', ...existing]);
    await run('git', ['commit', '-m', `content: publish ${movieId}`], {GIT_COMMITTER_DATE: committedAt, GIT_AUTHOR_DATE: committedAt});
    await run('git', ['push', 'origin', 'HEAD:main']);
    publishedToMain = true;
    commit = capture(['rev-parse', 'HEAD']);
  }

  const timeoutMs = pipeline.publishing.deployment_timeout_seconds * 1000;
  const pollMs = pipeline.publishing.deployment_poll_seconds * 1000;
  const deadline = Date.now() + timeoutMs;
  let lastReason = 'not_checked';
  while (Date.now() <= deadline) {
    const check = await verifyLiveRelease({
      pageUrl: workCanonicalUrl(baseUrl, slug),
      releaseId: quality.review_sha256,
      videoPath,
    });
    if (check.ready) {
      await store.finishJob({jobId: claimed.id, workerId, outcome: 'completed'});
      console.log(JSON.stringify({movie_id: movieId, publish_job_id: claimed.id, status: 'completed', commit, release_id: quality.review_sha256, live_url: workCanonicalUrl(baseUrl, slug)}, null, 2));
      process.exit(0);
    }
    lastReason = check.reason;
    await delay(pollMs);
  }
  throw Object.assign(new Error(`${movieId}: Cloudflare deployment timeout (${lastReason})`), {code: 'PUBLISH_DEPLOY_TIMEOUT'});
} catch (error) {
  if (!publishedToMain && error.workFailure) {
    // Leave files in place for repair. Do not delete, take down, or push.
    try { holdPublishForRepair({root, movieId, reason: error.message}); } catch (holdError) {
      console.error(holdError);
    }
  }
  const {outcome, errorCode} = publishFailureDisposition(claimed, error);
  await store.finishJob({
    jobId: claimed.id,
    workerId,
    outcome,
    errorCode,
    retryAt: outcome === 'retry' ? new Date(Date.now() + 15 * 60_000).toISOString() : null,
  });
  const detail = error.workFailure ?? {code: errorCode, message: error.message};
  console.log(PUBLISH_FAILURE_RESULT + JSON.stringify({movie_id: movieId, scope: error.workFailure ? 'work' : 'system', stage: 'publish', status: outcome, ...detail}));
  throw error;
}
