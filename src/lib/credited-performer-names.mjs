import {approvedPerformerChineseName} from './performer-title-name.mjs';

const escapePattern = (value) => value.replace(/[.*+?^$\x7b\x7d()|[\]\\]/gu, '\\$&');

export function creditedNameChanges(relations) {
  const byName = Map.groupBy(relations, ({source_name}) => source_name);
  return relations.flatMap(({source_name: prior, stable_source_id: id}) => {
    const name = approvedPerformerChineseName(id);
    if (!name || !prior || name === prior || byName.get(prior).length !== 1) return [];
    if (relations.some((other) => other.stable_source_id !== id &&
        approvedPerformerChineseName(other.stable_source_id) === prior)) return [];
    return [{id, prior, name}];
  }).sort((left, right) => right.prior.length - left.prior.length);
}

export function useApprovedCreditedNames(text, changes) {
  if (typeof text !== 'string' || !changes.length) return text;
  const byPrior = new Map(changes.map(({prior, name}) => [prior, name]));
  const patterns = changes.map(({prior}) => escapePattern(prior));
  // One pass leaves replacements untouched and preserves annotated original names.
  return text.replace(new RegExp(patterns.join('|'), 'gu'), (match, offset) => {
    const before = text.slice(0, offset);
    if (/[（(][^）)\r\n]*$/u.test(before) ||
        /(?:官方|原文|日文|來源|片商)(?:的)?(?:原名|原題|名稱|署名|藝名)[：:為是作「『\s]*$/u.test(before) ||
        /(?:舊名|曾用名|曾用藝名|又名|又譯)[：:「『\s]*$/u.test(before)) return match;
    return byPrior.get(match);
  });
}
