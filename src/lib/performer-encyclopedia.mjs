import {readdir, readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {batchThreeProtectedPaths} from './batch-three-protection.mjs';
import {resolveProjectRoot} from './project-root.mjs';
import {parsePerformerStableId, performerRouteSegment} from './performer-url.mjs';

const directory = resolve(resolveProjectRoot(), 'data/performer-encyclopedia');

export const encyclopediaIndexDecision = (encyclopedia) => {
  if (!encyclopedia) throw new Error('Encyclopedia is required');
  return {decision: 'INDEX_READY', reason: 'HAS_VERIFIED_ENCYCLOPEDIA'};
};

export const validatePerformerEncyclopedia = (record) => {
  if (record?.schema_version !== 'performer-encyclopedia-v1') throw new Error('Invalid encyclopedia schema_version');
  parsePerformerStableId(record.stable_performer_id);
  if (record.route_segment !== performerRouteSegment(record.stable_performer_id)) throw new Error(`${record.stable_performer_id}: encyclopedia route mismatch`);
  if (typeof record.identity?.zh_main !== 'string' || !record.identity.zh_main.trim()) throw new Error(`${record.stable_performer_id}: missing Chinese main name`);
  for (const key of ['frozen_page_name', 'aka']) {
    if (record.identity[key] !== undefined && (typeof record.identity[key] !== 'string' || !record.identity[key].trim())) throw new Error(`${record.stable_performer_id}: invalid identity.${key}`);
  }
  const {headshot} = record;
  if (headshot !== undefined) {
    if (!headshot || typeof headshot !== 'object' || Array.isArray(headshot)) throw new Error(`${record.stable_performer_id}: invalid headshot`);
    for (const key of ['src', 'alt', 'credit']) {
      if (typeof headshot[key] !== 'string' || !headshot[key].trim()) throw new Error(`${record.stable_performer_id}: invalid headshot.${key}`);
    }
    for (const key of ['width', 'height']) {
      if (!Number.isInteger(headshot[key]) || headshot[key] <= 0) throw new Error(`${record.stable_performer_id}: invalid headshot.${key}`);
    }
  }
  if (!Array.isArray(record.filmography) || !Array.isArray(record.picks)) throw new Error(`${record.stable_performer_id}: incomplete encyclopedia works`);
  const leads = new Set(record.filmography.filter((work) => work.kind === 'lead').map((work) => work.code));
  for (const pick of record.picks) {
    if (!leads.has(pick.code)) throw new Error(`${record.stable_performer_id}: pick ${pick.code} must be a lead filmography work`);
  }
  return record;
};

export const isProtectedEncyclopediaSupplement = (record) => record.preserve_profile === true
  && batchThreeProtectedPaths.has(`/actresses/${record.route_segment}/`);

export async function loadPerformerEncyclopedias({includeProtectedSupplements = false} = {}) {
  const files = (await readdir(directory)).filter((name) => name.endsWith('.json')).sort();
  const records = await Promise.all(files.map(async (name) => {
    const record = validatePerformerEncyclopedia(JSON.parse(await readFile(resolve(directory, name), 'utf8')));
    if (name !== `${record.route_segment}.json`) throw new Error(`${name}: encyclopedia filename mismatch`);
    return record;
  }));
  const ids = records.map((record) => record.stable_performer_id);
  if (new Set(ids).size !== ids.length) throw new Error('Duplicate encyclopedia performer ID');
  return includeProtectedSupplements ? records : records.filter((record) => !isProtectedEncyclopediaSupplement(record));
}
