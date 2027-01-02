import assert from 'node:assert/strict';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {HOURLY_REVIEW_ERROR, hourlyWorkFailure} from '../scripts/editorial/lib/hourly-work-review.mjs';
import {FileQueueStore} from '../scripts/queue/store.mjs';

test('the third consecutive work failure defers Editorial and lets the next work be claimed', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'cc18-hourly-review-'));
  t.after(() => rm(directory, {recursive: true, force: true}));
  const store = new FileQueueStore(join(directory, 'queue.json'));
  for (const [id, priority] of [['MIDA-913', 2], ['TEST-002', 1]]) {
    await store.upsertDiscovery({
      record: {id, source_url: `https://cc18.tv/player.php?uuid=${id}`, description: 'fixture'},
      classification: 'eligible', runId: null, priority, stages: ['editorial'],
    });
  }
  const first = await store.findJob({movieId: 'MIDA-913', stage: 'editorial'});
  const second = await store.findJob({movieId: 'TEST-002', stage: 'editorial'});
  const workerId = 'hourly-test';
  let now = new Date('2027-01-02T01:40:00Z');
  for (let attempt = 1; attempt <= 3; attempt++) {
    const claimed = await store.claim({stage: 'editorial', workerId, now});
    assert.equal(claimed.id, first.id);
    const {consecutiveFailures, ...result} = hourlyWorkFailure(claimed, now);
    assert.equal(consecutiveFailures, attempt);
    const finished = await store.finishJob({jobId: claimed.id, workerId, ...result, now});
    assert.equal(finished.status, attempt === 3 ? 'blocked' : 'retry');
    now = new Date(now.getTime() + 60 * 60_000);
  }
  assert.equal((await store.claim({stage: 'editorial', workerId, now})).id, second.id);
  const requeued = await store.requeueBlocked({jobId: first.id, allowedErrorCodes: [HOURLY_REVIEW_ERROR], resetAttempts: true});
  assert.equal(requeued.status, 'queued');
  assert.equal(requeued.attempt, 0);
});

test('unrelated errors break the streak and exhausted work stays available for review', () => {
  const job = {attempt: 4, max_attempts: 5, last_error_code: 'LOCAL_CODEX_EDITORIAL_FAILED'};
  assert.equal(hourlyWorkFailure(job).consecutiveFailures, 1);
  assert.equal(hourlyWorkFailure(job).outcome, 'retry');
  assert.equal(hourlyWorkFailure({...job, attempt: 5}).errorCode, HOURLY_REVIEW_ERROR);
});
