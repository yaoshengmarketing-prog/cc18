import {rename, rm} from 'node:fs/promises';

const BUSY = new Set(['EBUSY', 'EPERM', 'ENOTEMPTY', 'EACCES']);
const DEFAULT_DELAYS_MS = [200, 400, 800, 1600, 3200];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function stalePath(dir, now) {
  const stamp = new Date(now()).toISOString().replaceAll(/[-:]/g, '').replace('T', '-').replace(/\.\d+Z$/, 'Z');
  return `${String(dir).replace(/[/\\]+$/, '')}.stale-${stamp}`;
}

/**
 * 刪除暫存目錄。遇到 Windows EBUSY／檔案被占用時先重試，仍失敗就改名為 .stale-* 留給之後再清。
 * 不丟出占用錯誤、不殺占用中的程序。其他錯誤仍會丟出。
 */
export async function removeTempTree(dir, {
  label = 'temp',
  delaysMs = DEFAULT_DELAYS_MS,
  now = Date.now,
  rmFn = rm,
  renameFn = rename,
  log = console.log,
} = {}) {
  if (!dir) throw new Error('removeTempTree: missing path');
  let lastError;
  for (let attempt = 0; attempt <= delaysMs.length; attempt++) {
    try {
      await rmFn(dir, {recursive: true, force: true});
      return {ok: true, deferred: null};
    } catch (error) {
      if (error?.code === 'ENOENT') return {ok: true, deferred: null};
      lastError = error;
      if (!BUSY.has(error?.code)) throw error;
      if (attempt < delaysMs.length) await sleep(delaysMs[attempt]);
    }
  }
  const stale = stalePath(dir, now);
  try {
    await renameFn(dir, stale);
    log(JSON.stringify({
      event: 'temp_tree_cleanup_deferred',
      label,
      path: dir,
      stale,
      reason: lastError?.code,
    }));
    return {ok: false, deferred: stale};
  } catch (error) {
    log(JSON.stringify({
      event: 'temp_tree_cleanup_left_in_place',
      label,
      path: dir,
      reason: lastError?.code,
      rename_error: error.message,
    }));
    return {ok: false, deferred: null, error: lastError};
  }
}

export {BUSY as TEMP_TREE_BUSY_CODES, DEFAULT_DELAYS_MS};
