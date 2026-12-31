import {coverGrade, getCoverComparison} from './cover-check.mjs';

const legacyAssessedActorIds = new Map([
  // The verified conclusion names 大槻響. The source record also credits 依本詩織.
  ['DSOD-165', 'cc18.tv:actor:72'],
]);

/** @typedef {{catalog_code: string, href: string, performers: string[]}} WorkCard */
/** @typedef {{code: string, href: string, score: number, grade: string, conclusion: string}} PerformerCoverRating */

/** @param {Array<{card: WorkCard, performer_ids: string[]}>} movies */
export function performerCoverRatingsById(movies) {
  /** @type {Map<string, PerformerCoverRating[]>} */
  const byActor = new Map();
  for (const {card, performer_ids} of movies) {
    const code = card.catalog_code;
    const comparison = getCoverComparison(code);
    const score = comparison?.score;
    const grade = score == null ? null : coverGrade(score);
    if (score == null || !grade || !comparison?.conclusion) continue;

    const explicitlyAssessed = comparison.assessed_actor_id ?? legacyAssessedActorIds.get(code);
    const solePerformer = performer_ids.length === 1 && card.performers.length === 1
      && (comparison.credited_performer_count ?? 1) === 1 ? performer_ids[0] : null;
    const actor = explicitlyAssessed ?? solePerformer;
    if (!actor || !performer_ids.includes(actor)) continue;

    const rows = byActor.get(actor) ?? [];
    rows.push({code, href: card.href, score, grade, conclusion: comparison.conclusion});
    byActor.set(actor, rows);
  }
  return byActor;
}
