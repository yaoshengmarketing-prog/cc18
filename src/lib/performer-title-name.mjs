import pending from '../../data/localization/performer-title-name-pending.json' with {type: 'json'};
import {batchThreeProtectedPaths} from './batch-three-protection.mjs';

const pendingIds = new Set(pending.stable_actor_ids);
const withoutSpace = (name) => name.replace(/\s/gu, '');
export const isChineseName = (name) => /^[\p{Script=Han}々]+$/u.test(withoutSpace(name));

/** @param {string} primaryName @param {string | null} [japaneseName] */
export function formatPerformerTitleName(primaryName, japaneseName = null) {
  if (!isChineseName(primaryName)) return primaryName;

  const compactJapanese = withoutSpace(japaneseName ?? '');
  return compactJapanese && compactJapanese !== withoutSpace(primaryName)
    ? `${primaryName}（${compactJapanese}）`
    : primaryName;
}

export function canFormatPerformerTitleName(performer) {
  const {stable_performer_id: id, index_decision: index, primary_display_name: name} = performer;
  return index === 'INDEX_READY' && !pendingIds.has(id) && isChineseName(name);
}

/**
 * @param {{href: string, stable_performer_id: string, index_decision: string, primary_display_name: string, metadata_identity_label?: string}} performer
 * @param {string | null} [japaneseName]
 */
export function performerPageTitleName(performer, japaneseName = null) {
  const {href, primary_display_name: name} = performer;
  if (batchThreeProtectedPaths.has(href) || !canFormatPerformerTitleName(performer)) {
    return undefined;
  }
  const titleName = formatPerformerTitleName(name, japaneseName);
  // The existing metadata label disambiguates names shared by multiple actor IDs.
  return titleName === name && performer.metadata_identity_label !== undefined && performer.metadata_identity_label !== name
    ? undefined
    : titleName;
}
