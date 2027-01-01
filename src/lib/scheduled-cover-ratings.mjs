import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {resolveProjectRoot} from './project-root.mjs';
import {validateCoverRating} from './cover-rating-policy.mjs';

export function readScheduledCoverRating(id, root = resolveProjectRoot()) {
  if (!/^[A-Z0-9]+(?:-[A-Z0-9]+)+$/u.test(id)) return null;
  let facts;
  try {
    facts = JSON.parse(readFileSync(resolve(root, `data/official-facts/${id}.json`), 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
  if (facts.id !== id || facts.cover_comparison === undefined) return null;
  const {source, source_label, cover, samples, score, scores, checked_at, conclusion, tags, performer} =
    validateCoverRating(facts.cover_comparison, facts);
  const credited_performer_count = facts.performers_ja.length;
  let assessed_actor_id;
  if (credited_performer_count > 1) {
    const sourcePath = resolve(root, `data/source-records/${id}.json`);
    const record = JSON.parse(readFileSync(sourcePath, 'utf8'));
    const matches = (record.source_relations?.performers ?? []).filter(({source_name}) => source_name === performer);
    if (matches.length === 1) assessed_actor_id = matches[0].stable_source_id;
  }
  return {source, source_label, cover, sample: samples[0], note: conclusion, samples, score, scores,
    checked_at, conclusion, tags, credited_performer_count, assessed_actor_id};
}
