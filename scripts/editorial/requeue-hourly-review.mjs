import {fileURLToPath} from 'node:url';
import {isExcluded} from '../../src/lib/exclusions.mjs';
import {HOURLY_REVIEW_ERROR} from './lib/hourly-work-review.mjs';
import {WranglerQueueStore} from './lib/wrangler-queue-store.mjs';

const [movieId] = process.argv.slice(2);
if (process.argv.length !== 3 || !/^[A-Z0-9]+(?:-[A-Z0-9]+)+$/u.test(movieId ?? '')) {
  throw new Error('Usage: node scripts/editorial/requeue-hourly-review.mjs MOVIE-ID');
}
if (isExcluded(movieId)) throw new Error(`${movieId}: work cannot enter Editorial`);

const store = new WranglerQueueStore({root: fileURLToPath(new URL('../..', import.meta.url))});
const job = await store.findJob({movieId, stage: 'editorial', status: 'blocked'});
const requeued = job && await store.requeueBlocked({
  jobId: job.id, allowedErrorCodes: [HOURLY_REVIEW_ERROR], resetAttempts: true,
});
if (!requeued) throw new Error(`${movieId}: no hourly Editorial review to requeue`);
console.log(JSON.stringify({event: 'local_codex_editorial_requeued', movie_id: movieId, status: requeued.status}));
