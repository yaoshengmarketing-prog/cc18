import {batchThreeWorkEligible} from './batch-three-protection.mjs';
import {approvedPerformerChineseName, approvedPerformerTitleNames, canFormatPerformerTitleName, formatPerformerTitleName, performerTitleDecision} from './performer-title-name.mjs';
import {formatPageTitle} from './site-brand.mjs';

// Chinese titles commonly join cast names and phrases without whitespace.
const nameStart = /(?:^|[^\p{L}\p{N}（(]|[與和及])$/u;
const nameEnd = /^(?:$|[^\p{L}\p{N}]|[與和及的、，]|選片|影評|評析)/u;
// These connectors and editorial phrases may sit directly next to a credited stage name.
const creditedNameStart = /(?:[由是從和與看選及])$/u;
const creditedNameEnd = /^(?:等|這部|這次|其他|兩部|三部|兩種|兩作|三種|同居|改去|首次|出道|回歸|演出|演居酒屋|飾演|參與|作品|如何|知名度|密室|婚約|婚禮|女教師|熱瑜珈|職場|指示|語音|語言|按摩|短裙|叱責|魔鏡|特攝|[0-9]+小時)/u;
const openingParenthesis = /^\s*[（(]/u;

/** @returns {{name: string, formatted: string, approved?: boolean, fallback?: {name: string, formatted: string}} | undefined} */
export function workTitlePerformerName({code, performer, japaneseName}) {
  if (!performer || !batchThreeWorkEligible(code)) return undefined;
  const approved = approvedPerformerTitleNames(performer.stable_performer_id);
  const existing = formatWorkPerformerName(performer, performer.primary_display_name, japaneseName);
  const primary = approvedPerformerChineseName(performer.stable_performer_id);
  const officialName = approved?.name_ja ?? performer.name_ja;
  const current = primary && officialName && !performerTitleDecision(performer.stable_performer_id)?.preserve_title
    ? formatWorkPerformerName({...performer, index_decision: 'INDEX_READY'}, primary, officialName, Boolean(approved))
    : undefined;
  if (!current) return existing;
  if (existing?.name === current.name && existing.formatted === current.formatted) return current;
  return {...current, fallback: existing};
}

function formatWorkPerformerName(performer, name, japaneseName, approved = false) {
  if (!japaneseName || !canFormatPerformerTitleName(performer, name, approved)) return undefined;
  const formatted = formatPerformerTitleName(name, japaneseName, approved);
  return formatted === name ? undefined : {name, formatted, ...(approved ? {approved: true} : {})};
}

/**
 * @param {string} subject
 * @param {{name: string, formatted: string, approved?: boolean, fallback?: {name: string, formatted: string}} | undefined} performerName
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

function expandForName(subject, {name, formatted, approved = false}, {maxLength, branded = false, overlappingNames = []}) {
  for (let start = subject.indexOf(name); start !== -1; start = subject.indexOf(name, start + name.length)) {
    const end = start + name.length;
    const before = subject.slice(0, start);
    const after = subject.slice(end);
    const validStart = nameStart.test(before) || (approved && creditedNameStart.test(before));
    const validEnd = nameEnd.test(after) || (approved && creditedNameEnd.test(after));
    if (!validStart || !validEnd || /[（(][^）)]*$/u.test(before)) continue;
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
