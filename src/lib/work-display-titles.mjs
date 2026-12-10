import {autoExclusionTerms} from '../../scripts/editorial/lib/selection-gate.mjs';
import {isControlWork} from './control-group.mjs';
import {layoutPilotIds} from './layout-pilot.mjs';

const preservedIds = new Set(['WAAA-699', 'CEAD-763', 'ORECS-725', 'TKG-003', 'TKG-004']);

export const allowsWorkSeoNames = (id) => !isControlWork(id) && !preservedIds.has(id);

// This filters the additional title line, independently of editorial exclusion decisions.
export const studentTitleTerms = [
  ...autoExclusionTerms,
  '國中', '国中', '小學', '小学', '中學', '中学', '高中', '高校', '女學生', '女学生',
  '制服少女', '女子校生', '女子○生', '女子〇生', '女子●生',
];
const schoolAbbreviation = /(?<![a-z0-9])(?:JK|J[●○〇])(?![a-z0-9])/iu;

export function cleanWorkSourceTitle(id, value) {
  const title = value?.trim() ?? '';
  if (title.slice(0, id.length).toUpperCase() === id.toUpperCase() && /^\s/u.test(title.slice(id.length))) {
    return title.slice(id.length).trim();
  }
  return title;
}

export function workDisplayTitles({id, sourceTitle, heading, title, seoTitle, titleJa, translatedTitleZhTw}) {
  if (!allowsWorkSeoNames(id)) return {zhTitle: '', alternateNames: [], reason: 'preserved'};
  if (layoutPilotIds.has(id) && translatedTitleZhTw) {
    return {zhTitle: translatedTitleZhTw, alternateNames: [...new Set([titleJa?.trim(), translatedTitleZhTw].filter(Boolean))]};
  }
  const cleaned = cleanWorkSourceTitle(id, sourceTitle);
  const normalized = cleaned.normalize('NFKC');
  let reason;
  if (studentTitleTerms.some((term) => normalized.includes(term.normalize('NFKC'))) || schoolAbbreviation.test(normalized)) {
    reason = 'student';
  } else if (!/\p{Script=Han}/u.test(cleaned)) {
    reason = 'no-han';
  } else if ([heading, title, seoTitle].some((value) => cleanWorkSourceTitle(id, value) === cleaned)) {
    reason = 'duplicate';
  }
  const zhTitle = reason ? '' : cleaned;
  return {zhTitle, alternateNames: [...new Set([titleJa?.trim(), zhTitle].filter(Boolean))], reason};
}
