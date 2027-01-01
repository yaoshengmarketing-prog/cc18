import {randomUUID} from 'node:crypto';
import {mkdirSync, readFileSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {batchThreeWorkEligible} from '../../src/lib/batch-three-protection.mjs';
import {editorialPanelWorkEligible} from '../../src/lib/batch-editorial-panels.mjs';
import {validateOfficialFacts} from '../../src/lib/official-facts-policy.mjs';
import {autoExclusionDecision} from './lib/selection-gate.mjs';

export function recordCoverRating({root, movieId, entry}) {
  if (!/^[A-Z0-9]+(?:-[A-Z0-9]+)+$/u.test(movieId)) throw new Error('Invalid movie ID');
  if (!batchThreeWorkEligible(movieId) || !editorialPanelWorkEligible(movieId)) return 'protected_or_ineligible';
  const verified = JSON.parse(readFileSync(resolve(root, 'data/cover-comparison-verified.json'), 'utf8'));
  if (Object.hasOwn(verified, movieId)) return 'already_rated';

  const path = resolve(root, `data/official-facts/${movieId}.json`);
  let facts;
  try {
    facts = JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return 'missing_official_facts';
    throw error;
  }
  if (Object.hasOwn(facts, 'cover_comparison')) return 'already_rated';
  let source;
  try {
    source = JSON.parse(readFileSync(resolve(root, `data/source-records/${movieId}.json`), 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return 'missing_source_record';
    throw error;
  }
  if (source.id !== movieId || autoExclusionDecision({title: source.title, description: source.description}).excluded ||
    autoExclusionDecision({title: facts.title_ja}).excluded) {
    return 'protected_or_ineligible';
  }
  if ((source.source_relations?.performers?.length ?? 0) > facts.performers_ja.length) return 'incomplete_official_cast';
  const updated = validateOfficialFacts({...facts, cover_comparison: entry}, movieId);
  // Schedulers already serialize writes in each worktree. The file replacement is
  // atomic, and writes for different IDs never change the same Git path.
  const scratch = resolve(root, 'tmp');
  mkdirSync(scratch, {recursive: true});
  const temporary = resolve(scratch, `${movieId}-cover-rating-${randomUUID()}.tmp`);
  try {
    writeFileSync(temporary, JSON.stringify(updated, null, 2) + '\n', {encoding: 'utf8', flag: 'wx'});
    renameSync(temporary, path);
  } finally {
    rmSync(temporary, {force: true});
  }
  return 'recorded';
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const movieId = process.argv[2];
  const root = resolve(import.meta.dirname, '../..');
  try {
    const entry = JSON.parse(readFileSync(0, 'utf8').replace(/^\uFEFF/u, ''));
    const status = recordCoverRating({root, movieId, entry});
    console.log(JSON.stringify({event: 'cover_rating', movie_id: movieId, status}));
  } catch (error) {
    console.error(JSON.stringify({event: 'cover_rating', movie_id: movieId, status: 'rejected', reason: error.message}));
    process.exitCode = 1;
  }
}
