import {readFile, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {performerDictionary, validatePerformerRelations, validateSeriesRelations} from '../build-movie-master.mjs';
import {assertCc18Url, parseWorkPage} from '../source/cc18-parser.mjs';
import {isExcluded} from '../../src/lib/exclusions.mjs';
import {EDITORIAL_WORK_ERROR_EXIT} from '../editorial/lib/hourly-work-review.mjs';

export const SOURCE_WORK_ERROR_EXIT = 43;

export function restoreSourceRelations({source, fresh, localization}) {
  // Only repair identities from the same source facts, never infer IDs from names.
  for (const key of ['id', 'title', 'release_date', 'actress', 'series']) {
    if (JSON.stringify(source[key] ?? null) !== JSON.stringify(fresh[key] ?? null)) {
      throw Object.assign(new Error(`${source.id}: refreshed source changed ${key}; editorial review required`), {code: 'SOURCE_FACTS_MISMATCH'});
    }
  }
  const repaired = {...source, source_relations: fresh.source_relations, fetched_at: fresh.fetched_at};
  validateSourceForPublication({movieId: source.id, source: repaired, localization});
  return repaired;
}

// Use the publisher's identity rules before any paid content or media generation.
export function validateSourceForPublication({movieId, source, localization}) {
  validateWorkSource({movieId, source, localizations: performerDictionary(localization)});
}

function validateWorkSource({movieId, source, localizations}) {
  if (isExcluded(movieId)) throw new Error(`${movieId}: excluded work cannot be published`);
  if (source?.id !== movieId) throw new Error(`${movieId}: source identity mismatch`);
  validatePerformerRelations({catalogCode: movieId, source, isPublished: true,
    localizations, usedPerformerIds: new Set()});
  validateSeriesRelations({catalogCode: movieId, source, isPublished: true, seriesNamesByStableId: new Map()});
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const movieId = process.argv[2];
  const root = resolve(import.meta.dirname, '../..');
  try {
    if (!/^[A-Z0-9]+(?:-[A-Z0-9]+)+$/.test(movieId ?? '')) throw new Error('Expected an exact movie ID');
    const [source, localization] = await Promise.all([
      readFile(resolve(root, `data/source-records/${movieId}.json`), 'utf8').then(JSON.parse),
      readFile(resolve(root, 'data/localization/performers-zh-tw.json'), 'utf8').then(JSON.parse),
    ]);
    const localizations = performerDictionary(localization);
    try {
      validateWorkSource({movieId, source, localizations});
    } catch (error) {
      if (process.argv.includes('--editorial-work-exit')) {
        throw Object.assign(error, {code: 'EDITORIAL_WORK_FAILURE'});
      }
      if (!process.argv.includes('--repair-source')) throw error;
      const url = assertCc18Url(source.source_url);
      const response = await fetch(url, {signal: AbortSignal.timeout(30_000)});
      if (!response.ok) throw new Error(`${movieId}: source refresh HTTP ${response.status}`);
      const html = await response.text();
      let fresh;
      try {
        fresh = parseWorkPage(html, url.href);
      } catch (parseError) {
        // A previously verified date fallback belongs to this exact saved source.
        if (parseError.message === 'CC18 work page missing required field: release_date' && source.release_date_source_url) {
          fresh = parseWorkPage(html, url.href, {verifiedReleaseDate: source.release_date});
        } else {
          if (/^CC18 work page missing required field: (?:id|title|release_date)$/u.test(parseError.message)) {
            parseError.code = 'SOURCE_FACTS_MISMATCH';
          }
          throw parseError;
        }
      }
      const repaired = restoreSourceRelations({source, fresh, localization});
      await writeFile(resolve(root, `data/source-records/${movieId}.json`), `${JSON.stringify(repaired, null, 2)}\n`);
      console.log(JSON.stringify({event: 'source_relations_restored', movie_id: movieId}));
    }
    console.log(JSON.stringify({event: 'source_publish_preflight_passed', movie_id: movieId}));
  } catch (error) {
    console.error(JSON.stringify({event: 'source_publish_preflight_failed', movie_id: movieId, reason: error.message}));
    const workExit = {SOURCE_FACTS_MISMATCH: SOURCE_WORK_ERROR_EXIT, EDITORIAL_WORK_FAILURE: EDITORIAL_WORK_ERROR_EXIT};
    process.exitCode = workExit[error.code] ?? 42;
  }
}
