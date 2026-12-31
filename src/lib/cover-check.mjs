import legacyData from '../../data/cover-comparison-pilot.json' with {type: 'json'};
import verifiedData from '../../data/cover-comparison-verified.json' with {type: 'json'};
import {editorialPanelWorkEligible} from './batch-editorial-panels.mjs';
import {batchThreeWorkEligible} from './batch-three-protection.mjs';
import {normalizeCatalogCode} from './catalog-search.mjs';
import {additionalPerformerSearchNames} from './performer-multilingual.mjs';
import {readScheduledCoverRating} from './scheduled-cover-ratings.mjs';

// 別名可能缺漏、為空值或不是物件；只保留可讀取的物件，避免三語名稱函式出錯。
function safeSearchNames(names) {
  const source = names && typeof names === 'object' ? names : {};
  const aliases = Array.isArray(source.aliases)
    ? source.aliases.filter((alias) => alias && typeof alias === 'object')
    : [];
  return {...source, aliases};
}

export function coverSearchValues(card, castNames, cast) {
  const names = cast.flatMap((person) => [
    person.display_name, person.display_name_zh_tw, person.name_ja, person.source_name,
    ...(person.searchable_aliases ?? []),
    ...additionalPerformerSearchNames(safeSearchNames(person.names)),
    ...(Array.isArray(person.names?.aliases) ? person.names.aliases : []).map((alias) => typeof alias === 'string' ? alias : alias?.value),
    ...(person.sourced_search_names ?? []),
    ...(person.partial_search_names ?? []),
  ]);
  const values = [card.catalog_code, ...castNames, ...card.performers, ...names]
    .filter((value) => typeof value === 'string')
    .map(normalizeCatalogCode)
    .filter(Boolean);
  return [...new Set(values)];
}

/** @typedef {{cover: string, sample: string, note: string, checked_at: string, source?: string, source_label?: string}} LegacyComparison */
/** @typedef {{samples: string[], score: number, conclusion: string, checked_at: string, assessed_actor_id?: string, credited_performer_count?: number}} VerifiedComparison */
/** @typedef {LegacyComparison & Partial<VerifiedComparison>} CoverComparison */

/** @type {Record<string, LegacyComparison>} */
const legacy = legacyData;
/** @type {Record<string, VerifiedComparison & Partial<LegacyComparison>>} */
const verified = verifiedData;

export const coverGradeBands = [
  {min: 85, label: '高還原'},
  {min: 70, label: '微幅修圖'},
  {min: 0, label: '落差明顯'},
];

/** @param {number} score */
export function coverGrade(score) {
  if (!Number.isInteger(score) || score < 0 || score > 100) return null;
  return coverGradeBands.find(({min}) => score >= min)?.label ?? null;
}

/** @param {string} code @returns {CoverComparison | null} */
export function getCoverComparison(code) {
  if (!batchThreeWorkEligible(code) || !editorialPanelWorkEligible(code)) return null;

  const existing = legacy[code];
  const entry = verified[code];
  if (!entry) return readScheduledCoverRating(code) ?? existing ?? null;
  if (existing) return {
    ...existing,
    cover: entry.cover ?? existing.cover,
    source: entry.source ?? existing.source,
    source_label: entry.source_label ?? existing.source_label,
    samples: entry.samples,
    score: entry.score,
    assessed_actor_id: entry.assessed_actor_id,
    credited_performer_count: entry.credited_performer_count,
    conclusion: entry.conclusion,
    checked_at: entry.checked_at,
  };
  const {cover, samples, conclusion} = entry;
  return cover ? {...entry, cover, sample: samples[0], note: conclusion} : null;
}
