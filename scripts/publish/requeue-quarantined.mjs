import {queueStoreFromEnvironment} from '../queue/store.mjs';
import {WORK_FAILURE_PREFIX} from './lib/work-failure.mjs';

const [movieId] = process.argv.slice(2);
if (!/^[A-Z0-9]+(?:-[A-Z0-9]+)+$/u.test(movieId ?? '') || process.argv.length !== 3) {
  throw new Error('Usage: node scripts/publish/requeue-quarantined.mjs MOVIE-ID');
}
const store = queueStoreFromEnvironment({mode: 'd1'});
const job = await store.findJob({movieId, stage: 'publish'});
if (job?.status !== 'blocked' || !job.last_error_code?.startsWith(WORK_FAILURE_PREFIX)) {
  throw new Error(movieId + ': no quarantined publication to requeue');
}
const requeued = await store.requeueBlocked({jobId: job.id, allowedErrorCodes: [job.last_error_code], resetAttempts: true});
if (!requeued) throw new Error(movieId + ': publication changed while requeueing');
console.log(JSON.stringify({movie_id: movieId, status: requeued.status}));
