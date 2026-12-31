import {batchThreeWorkEligible} from './batch-three-protection.mjs';
import {approvedPerformerTitleNames, canFormatPerformerTitleName, formatPerformerTitleName} from './performer-title-name.mjs';
import {formatPageTitle} from './site-brand.mjs';

// Chinese titles commonly join cast names and phrases without whitespace.
const nameStart = /(?:^|[^\p{L}\p{N}（(])$/u;
const nameEnd = /^(?:$|[^\p{L}\p{N}]|[與和及的])/u;
const openingParenthesis = /^\s*[（(]/u;

/** @returns {{name: string, formatted: string, fallback?: {name: string, formatted: string}} | undefined} */
export function workTitlePerformerName({code, performer, japaneseName}) {
  if (!performer || !batchThreeWorkEligible(code)) return undefined;
  const approved = approvedPerformerTitleNames(performer.stable_performer_id);
  const existing = formatWorkPerformerName(performer, performer.primary_display_name, japaneseName);
  const current = approved && formatWorkPerformerName(performer, approved.display_name_zh_tw, approved.name_ja);
  if (!current || (existing?.name === current.name && existing.formatted === current.formatted)) return existing;
  return {...current, fallback: existing};
}

function formatWorkPerformerName(performer, name, japaneseName) {
  if (!japaneseName || !canFormatPerformerTitleName(performer, name)) return undefined;
  const formatted = formatPerformerTitleName(name, japaneseName);
  return formatted === name ? undefined : {name, formatted};
}

/**
 * @param {string} subject
 * @param {{name: string, formatted: string, fallback?: {name: string, formatted: string}} | undefined} performerName
 * @param {{maxLength: number, branded?: boolean, overlappingNames?: string[]}} options
 */
export function expandWorkTitle(subject, performerName, options) {
  if (!performerName) return subject;
  const preferred = expandForName(subject, performerName, options);
  if (!performerName.fallback) return preferred;
  // Keep the existing expansion when the title still uses its previous Chinese spelling.
  const existing = expandForName(subject, performerName.fallback, options);
  const countHan = (title) => (title.match(/\p{Script=Han}/gu) ?? []).length;
  return preferred === subject || countHan(preferred) < countHan(existing) ? existing : preferred;
}

function expandForName(subject, {name, formatted}, {maxLength, branded = false, overlappingNames = []}) {
  for (let start = subject.indexOf(name); start !== -1; start = subject.indexOf(name, start + name.length)) {
    const end = start + name.length;
    const before = subject.slice(0, start);
    const after = subject.slice(end);
    if (!nameStart.test(before) || !nameEnd.test(after) || /[（(][^）)]*$/u.test(before)) continue;
    if (overlappingNames.some((longer) => {
      if (longer === name) return false;
      const firstPossibleStart = Math.max(0, end - longer.length);
      const position = subject.indexOf(longer, firstPossibleStart);
      return position >= 0 && position <= start;
    })) continue;
    if (openingParenthesis.test(after)) return subject;
    const expanded = before + formatted + after;
    const rendered = branded ? formatPageTitle(expanded) : expanded;
    return [...rendered].length <= maxLength ? expanded : subject;
  }
  return subject;
}
