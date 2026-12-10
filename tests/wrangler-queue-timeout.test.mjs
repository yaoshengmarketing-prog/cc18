import {spawn} from 'node:child_process';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import test from 'node:test';
import {WranglerQueueStore} from '../scripts/editorial/lib/wrangler-queue-store.mjs';

test('a hung Wrangler SELECT is stopped with a clear error and is not retried', async () => {
  let calls = 0;
  let exit;
  const store = new WranglerQueueStore({
    root: process.cwd(),
    timeoutMs: 100,
    spawnImpl: (file, _args, options) => {
      calls++;
      const child = spawn(file, ['-e', 'setInterval(() => {}, 1000)'], options);
      exit = once(child, 'exit');
      return child;
    },
  });

  await assert.rejects(store.query({sql: 'SELECT 1'}), /Wrangler D1 execute timed out after 100 ms/);
  const [code] = await exit;
  assert.notEqual(code, 0);
  assert.equal(calls, 1);
});

test('a successful execution keeps the parsed response', async () => {
  const expected = [{success: true, results: [{id: 1}]}];
  const store = new WranglerQueueStore({
    root: process.cwd(),
    spawnImpl: (file, _args, options) =>
      spawn(file, ['-e', `process.stdout.write(${JSON.stringify(JSON.stringify(expected))})`], options),
  });

  assert.deepEqual(await store.query({sql: 'SELECT 1'}), expected);
});
