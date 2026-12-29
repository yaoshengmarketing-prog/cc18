import {batchThreeWorkEligible} from './batch-three-protection.mjs';
import {approvedPerformerTitleNames, canFormatPerformerTitleName, formatPerformerTitleName} from './performer-title-name.mjs';
import {formatPageTitle} from './site-brand.mjs';

// Chinese titles commonly join cast names and phrases without whitespace.
const nameStart = /(?:^|[^\p{L}\p{N}（(])$/u;
const nameEnd = /^(?:$|[^\p{L}\p{N}]|[與和及的])/u;
const openingParenthesis = /^\s*[（(]/u;

export function workTitlePerformerName({code, performer, japaneseName}) {
  if (!performer || !batchThreeWorkEligible(code)) return undefined;
  const approved = approvedPerformerTitleNames(performer.stable_performer_id);
  const name = approved?.display_name_zh_tw ?? performer.primary_display_name;
  const original = approved?.name_ja ?? japaneseName;
  if (!original || !canFormatPerformerTitleName(performer, name)) return undefined;
  const formatted = formatPerformerTitleName(name, original);
  return formatted === name ? undefined : {name, formatted};
}

/**
 * @param {string} subject
 * @param {{name: string, formatted: string} | undefined} performerName
 * @param {{maxLength: number, branded?: boolean, overlappingNames?: string[]}} options
 */
export function expandWorkTitle(subject, performerName, {maxLength, branded = false, overlappingNames = []}) {
  if (!performerName) return subject;
  const {name, formatted} = performerName;
  for (let start = subject.indexOf(name); start !== -1; start = subject.indexOf(name, start + name.length)) {
    const end = start + name.length;
    const before = subject.slice(0, start);
    const after = subject.slice(end);
    if (!nameStart.test(before) || !nameEnd.test(after) || /[（(][^）)]*$/u.test(before)) continue;
    if (overlappingNames.some((longer) => {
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
