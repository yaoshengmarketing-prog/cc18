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
