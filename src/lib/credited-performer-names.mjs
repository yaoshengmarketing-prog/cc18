import {batchThreeWorkEligible} from './batch-three-protection.mjs';
import localization from '../../data/localization/performers-zh-tw.json' with {type: 'json'};
import {approvedPerformerChineseName, approvedPerformerTitleNames, isChineseName} from './performer-title-name.mjs';

const records = new Map(localization.performers.map((record) => [record.source_actor_id, record]));
const knownNames = (id) => {
  const record = records.get(id);
  const approved = approvedPerformerTitleNames(id);
  return [record?.source_name, ...(record?.source_name_variants ?? []), record?.name_ja, approved?.name_ja, approved?.display_name_zh_tw,
    record?.display_name_zh_tw, ...(record?.aliases ?? []).map(({name}) => name),
    ...(approved?.aliases ?? []).map(({name}) => name)].filter(Boolean);
};
const escapePattern = (value) => value.replace(/[.*+?^$\x7b\x7d()|[\]\\]/gu, '\\$&');

export function creditedNameChanges(relations) {
  const owners = new Map();
  const candidates = new Map();
  for (const {stable_source_id: id, source_name: source} of relations) {
    const name = approvedPerformerChineseName(id);
    for (const prior of new Set([source, ...knownNames(id)].filter(Boolean))) {
      if (!owners.has(prior)) owners.set(prior, new Set());
      owners.get(prior).add(id);
      if (name && prior !== name && (prior === source || isChineseName(prior))) {
        candidates.set(prior, {id, prior, name});
      }
    }
  }
  return [...candidates.values()].filter(({prior}) => owners.get(prior).size === 1)
    .sort((left, right) => right.prior.length - left.prior.length);
}

const hanCount = (text) => (text.match(/\p{Script=Han}/gu) ?? []).length;

export const displayNameWithShorterAlias = (name, prior) => {
  if (prior.startsWith(name + '（') && prior.endsWith('）')) return prior;
  return hanCount(name) < hanCount(prior) || /\p{Decimal_Number}/u.test(prior)
    ? name + '（又譯：' + prior + '）' : name;
};

export function useApprovedCreditedNames(text, changes, {preserveOfficial = false, keepShorterAliases = false} = {}) {
  if (typeof text !== 'string' || !changes.length) return text;
  const byPrior = new Map(changes.map((change) => [change.prior, change]));
  // Match complete known spellings in one pass. A canonical name can contain an old spelling.
  const canonical = [...new Set(changes.map(({name}) => name))].sort((a, b) => b.length - a.length);
  const alternatives = [...new Set([...canonical, ...byPrior.keys()])]
    .sort((a, b) => b.length - a.length).map(escapePattern);
  return text.replace(new RegExp(alternatives.join('|'), 'gu'), (match, offset) => {
    const change = byPrior.get(match);
    if (!change || canonical.includes(match)) return match;
    const before = text.slice(0, offset);
    if (/[（(][^）)\r\n]*$/u.test(before) ||
        /(?:官方|原文|日文|來源|片商)(?:的)?(?:原名|原題|名稱|署名|藝名)[^。；\r\n]{0,60}$/u.test(before) ||
        /(?:舊名|曾用名|曾用藝名|又名|又譯)[：:「『\s]*$/u.test(before) ||
        /(?:https?:\/\/|\/works\/)[^\s)\]"<>]*$/u.test(before)) return match;
    if (preserveOfficial && (hanCount(change.name) < hanCount(match) ||
        [records.get(change.id)?.name_ja, approvedPerformerTitleNames(change.id)?.name_ja].includes(match))) return match;
    return keepShorterAliases ? displayNameWithShorterAlias(change.name, match) : change.name;
  });
}

const publicFields = ['title', 'workTitle', 'displayShortTitle', 'seoTitle', 'socialTitle',
  'translatedTitleZhTw', 'shortReview', 'editorialAngle'];

export function projectWorkDisplayNames(data, relations) {
  if (!batchThreeWorkEligible(data.id)) return data;
  const changes = creditedNameChanges(relations);
  if (!changes.length) return data;
  return {...data, ...Object.fromEntries(publicFields.map((field) =>
    [field, useApprovedCreditedNames(data[field], changes)]))};
}
