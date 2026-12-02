// Decide whether a refresh snapshot may be written and handed to the writer.
// If the fetched facts belong to a different work (catalog / performers / title),
// keep any previously verified facts on disk and do not present the new snapshot as usable.
export function resolveRefreshWrite({incoming, existing = null, align = null}) {
  if (align && align.ok === false) {
    return {
      write: false,
      facts: existing ?? null,
      usable: false,
      rejected: true,
      reason: align.reason || 'mismatch',
    };
  }
  const facts = incoming ?? null;
  const usable = Boolean(
    facts
    && facts.fetch_status === 'read'
    && ((facts.dates?.length ?? 0) > 0 || (facts.runtimes?.length ?? 0) > 0),
  );
  return {
    write: true,
    facts,
    usable,
    rejected: false,
    reason: align?.reason ?? null,
  };
}

// refresh-page-facts.mjs 在比對失敗時以這個代碼結束；呼叫端（local-codex-run、本機 oldfix-run）
// 看到它就跳過這次更新，不把對不上的資料交給寫手，也不排除、不下架該作品。
export const REFRESH_REJECTED_EXIT_CODE = 3;

export function isRefreshRejected(brief) {
  return Boolean(brief && brief.rejected === true && brief.usable === false);
}