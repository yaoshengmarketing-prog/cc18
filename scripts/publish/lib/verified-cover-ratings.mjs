import {randomUUID} from 'node:crypto';
import {readFileSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {batchThreeWorkEligible} from '../../../src/lib/batch-three-protection.mjs';
import {editorialPanelWorkEligible} from '../../../src/lib/batch-editorial-panels.mjs';
import {readScheduledCoverRating} from '../../../src/lib/scheduled-cover-ratings.mjs';

export const VERIFIED_COVER_PATH = 'data/cover-comparison-verified.json';

/**
 * The publisher works from a fresh base. Permit only the exact append produced
 * from this checkout's approved facts, including on a same-checkout retry.
 */
export function syncVerifiedCoverRatings({root, baseline, records}) {
  const existing = JSON.parse(baseline);
  const additions = {};
  for (const {id, review_status: status} of records) {
    if (status !== 'published' || Object.hasOwn(existing, id)
      || !batchThreeWorkEligible(id) || !editorialPanelWorkEligible(id)) continue;
    const rating = readScheduledCoverRating(id, root);
    if (!rating) continue;
    const {sample, note, ...verified} = rating;
    additions[id] = verified;
  }
  const ids = Object.keys(additions);
  const path = resolve(root, VERIFIED_COVER_PATH);
  const current = readFileSync(path, 'utf8');
  const eol = current.includes('\r\n') ? '\r\n' : '\n';
  const original = baseline.replace(/\r?\n/gu, eol);
  const close = original.lastIndexOf('}');
  const prefix = original.slice(0, close).trimEnd();
  const blocks = JSON.stringify(additions, null, 2).slice(1, -2).replaceAll('\n', eol);
  const next = ids.length ? prefix + (Object.keys(existing).length ? ',' : '') + blocks + eol + original.slice(close) : original;
  if (current !== original && current !== next) {
    throw new Error('Publisher refuses unrelated changes to ' + VERIFIED_COVER_PATH);
  }
  if (current !== next) {
    const temporary = path + '.' + randomUUID() + '.tmp';
    try {
      writeFileSync(temporary, next, {encoding: 'utf8', flag: 'wx'});
      renameSync(temporary, path);
    } finally {
      rmSync(temporary, {force: true});
    }
  }
  return ids;
}
