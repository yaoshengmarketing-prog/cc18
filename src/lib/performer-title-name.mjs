import evidence from '../../data/localization/performer-name-evidence.json' with {type: 'json'};
import localization from '../../data/localization/performers-zh-tw.json' with {type: 'json'};
import pending from '../../data/localization/performer-title-name-pending.json' with {type: 'json'};
import {batchThreeProtectedPaths} from './batch-three-protection.mjs';

export function buildApprovedPerformerTitleNames(records) {
  // The protected experiment snapshots track the original performer records.
  const names = new Map(Object.entries(records.approved_names_for_protected_performers ?? {}));
  for (const {source_actor_id: id, approved_names: approved} of records.performers) {
    if (approved) names.set(id, approved);
  }
  return names;
}

const approvedNamesById = buildApprovedPerformerTitleNames(localization);
export const approvedPerformerTitleNames = (id) => approvedNamesById.get(id);
const localizedChineseById = new Map(localization.performers.map(({source_actor_id, display_name_zh_tw}) =>
  [source_actor_id, display_name_zh_tw]));
export const approvedPerformerChineseName = (id) =>
  approvedPerformerTitleNames(id)?.display_name_zh_tw ?? localizedChineseById.get(id);

const pendingIds = new Set(pending.stable_actor_ids);
const withoutSpace = (name) => name.replace(/\s/gu, '');
export const isChineseName = (name) => /^[\p{Script=Han}々]+$/u.test(withoutSpace(name));

/** @param {string} primaryName @param {string | null} [japaneseName] @param {boolean} [approved] */
export function formatPerformerTitleName(primaryName, japaneseName = null, approved = false) {
  if (/[()（）]/u.test(primaryName) || (!approved && !isChineseName(primaryName))) return primaryName;

  const compactJapanese = withoutSpace(japaneseName ?? '');
  return compactJapanese && compactJapanese !== withoutSpace(primaryName)
    ? `${primaryName}（${compactJapanese}）`
    : primaryName;
}

export function canFormatPerformerTitleName(performer, name = performer.primary_display_name, approved = false) {
  const {stable_performer_id: id, index_decision: index} = performer;
  return index === 'INDEX_READY' && !pendingIds.has(id) && (approved || isChineseName(name));
}

/**
 * @param {{href: string, stable_performer_id: string, index_decision: string, primary_display_name: string, metadata_identity_label?: string}} performer
 * @param {string | null} [japaneseName]
 */
export function performerPageTitleName(performer, japaneseName = null) {
  const {href, stable_performer_id: id, index_decision: index, primary_display_name: name} = performer;
  if (index !== 'INDEX_READY' || batchThreeProtectedPaths.has(href)) {
    return undefined;
  }
  const decision = performerTitleDecision(id);
  if (decision?.preserve_title || pendingIds.has(id)) return undefined;
  const approved = approvedPerformerTitleNames(id);
  if (!approved && decision?.primary) return formatPerformerTitleName(decision.primary, decision.japanese, true);
  const primary = approved?.display_name_zh_tw ?? name;
  if (!approved && !isChineseName(primary)) return undefined;
  const titleName = formatPerformerTitleName(primary, approved?.name_ja ?? decision?.japanese ?? japaneseName, Boolean(approved));
  // The existing metadata label disambiguates names shared by multiple actor IDs.
  return titleName === name && performer.metadata_identity_label !== undefined && performer.metadata_identity_label !== name
    ? undefined
    : titleName;
}

/** @typedef {{primary?: string, japanese: string, preserve_title?: boolean, intro?: string, aliases?: string[], excluded_aliases?: string[], excluded_search_names?: string[], search_only?: string[], reading?: string, official_profile?: string, shared_title_with?: string, checked_at: string}} PerformerTitleDecision */
/** @returns {PerformerTitleDecision | undefined} */
export function performerTitleDecision(id) {
  return evidence[id]?.title_decision;
}

/** @param {string | null} [romaji] */
export function performerPageAliases(performer, titleName, romaji = null) {
  const existing = performer.legacy_display_name
    ? [...new Set([...performer.schema_alternate_names, performer.legacy_display_name])]
    : performer.schema_alternate_names;
  const id = performer.stable_performer_id;
  const decision = titleName && performerTitleDecision(id);
  const approved = titleName && approvedPerformerTitleNames(id);
  if (!decision?.primary && !approved) return existing;
  const normalize = (name) => withoutSpace(name.normalize('NFKC')).toLowerCase();
  const seen = new Set([normalize(performer.primary_display_name), ...(decision?.excluded_aliases ?? []).map(normalize)]);
  if (!decision?.primary) existing.forEach((name) => seen.add(normalize(name)));
  const aliases = decision?.primary
    ? [...(decision.aliases ?? []), decision.japanese, romaji, ...existing]
    : [approved.display_name_zh_tw, approved.name_ja, romaji,
      ...approved.aliases.filter(({search_only}) => !search_only).map(({name}) => name)];
  const unique = aliases.filter((name) => {
    if (!name) return false;
    const key = normalize(name);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return decision?.primary ? unique : [...existing, ...unique];
}
