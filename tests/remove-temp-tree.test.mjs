import test from 'node:test';
import assert from 'node:assert/strict';
import {removeTempTree} from '../scripts/lib/remove-temp-tree.mjs';

const busy = (code = 'EBUSY') => {
  const error = new Error(code);
  error.code = code;
  return error;
};

test('succeeds on the first removal', async () => {
  const calls = [];
  const result = await removeTempTree('C:\\Temp\\cc18-one-work-x', {
    delaysMs: [1, 1],
    rmFn: async (dir) => { calls.push(dir); },
  });
  assert.equal(result.ok, true);
  assert.equal(result.deferred, null);
  assert.deepEqual(calls, ['C:\\Temp\\cc18-one-work-x']);
});

test('retries EBUSY then succeeds', async () => {
  let n = 0;
  const result = await removeTempTree('/tmp/cc18-one-work-x', {
    delaysMs: [1, 1],
    rmFn: async () => { n++; if (n < 3) throw busy(); },
  });
  assert.equal(result.ok, true);
  assert.equal(n, 3);
});

test('renames to .stale-* when retries are exhausted, and does not throw', async () => {
  const logs = [];
  const result = await removeTempTree('/tmp/cc18-one-work-x', {
    label: 'cc18-one-work',
    delaysMs: [1],
    now: () => Date.UTC(2026, 11, 2, 5, 0, 0),
    rmFn: async () => { throw busy(); },
    renameFn: async (from, to) => { assert.equal(from, '/tmp/cc18-one-work-x'); assert.match(to, /\.stale-20261202-050000Z$/); },
    log: (line) => logs.push(JSON.parse(line)),
  });
  assert.equal(result.ok, false);
  assert.match(result.deferred, /\.stale-20261202-050000Z$/);
  assert.equal(logs[0].event, 'temp_tree_cleanup_deferred');
  assert.equal(logs[0].reason, 'EBUSY');
});

test('leaves the directory in place if rename also fails, and still does not throw', async () => {
  const result = await removeTempTree('/tmp/cc18-one-work-x', {
    delaysMs: [],
    rmFn: async () => { throw busy('EPERM'); },
    renameFn: async () => { throw new Error('access denied'); },
    log: () => {},
  });
  assert.equal(result.ok, false);
  assert.equal(result.deferred, null);
  assert.equal(result.error.code, 'EPERM');
});

test('ENOENT is treated as already removed', async () => {
  const result = await removeTempTree('/tmp/missing', {
    rmFn: async () => { const error = new Error('gone'); error.code = 'ENOENT'; throw error; },
  });
  assert.equal(result.ok, true);
});

test('non-busy errors are still thrown', async () => {
  await assert.rejects(
    () => removeTempTree('/tmp/x', {rmFn: async () => { const error = new Error('EIO'); error.code = 'EIO'; throw error; }}),
    {code: 'EIO'},
  );
});
