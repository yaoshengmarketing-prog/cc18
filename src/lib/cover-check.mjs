import legacyData from '../../data/cover-comparison-pilot.json' with {type: 'json'};
import verifiedData from '../../data/cover-comparison-verified.json' with {type: 'json'};
import {editorialPanelWorkEligible} from './batch-editorial-panels.mjs';
import {batchThreeWorkEligible} from './batch-three-protection.mjs';

/** @typedef {{cover: string, sample: string, note: string, checked_at: string, source?: string, source_label?: string}} LegacyComparison */
/** @typedef {{samples: string[], score: number, conclusion: string, checked_at: string}} VerifiedComparison */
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
  if (!Object.hasOwn(legacy, code) && !Object.hasOwn(verified, code)) return null;
  if (!batchThreeWorkEligible(code) || !editorialPanelWorkEligible(code)) return null;

  const existing = legacy[code];
  const entry = verified[code];
  if (!entry) return existing ?? null;
  if (existing) return {...existing, samples: entry.samples, score: entry.score, conclusion: entry.conclusion, checked_at: entry.checked_at};
  const {cover, samples, conclusion} = entry;
  return cover ? {...entry, cover, sample: samples[0], note: conclusion} : null;
}
