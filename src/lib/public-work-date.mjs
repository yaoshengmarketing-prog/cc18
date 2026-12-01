const validDate = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
};

export function resolvePublicWorkDate(sourceDate, facts, catalogCode, overrideDate = null) {
  const official = facts?.fetch_status === 'read' && facts.id === catalogCode
    ? facts.dates?.find((item) => (
      ['official_release', 'dvd_release'].includes(item.type)
      && validDate(item.value)
      && facts.sources?.[item.source]?.url?.startsWith('https://')
      && validDate(facts.sources[item.source].checked_at)
    ))
    : null;
  if (validDate(overrideDate)) {
    if (official && official.value !== overrideDate) throw new Error(`${catalogCode}: official release override disagrees with official facts`);
    return {release_date: overrideDate, date_source: 'official_release'};
  }
  if (official) return {release_date: official.value, date_source: 'official_release'};
  return {release_date: validDate(sourceDate) ? sourceDate : null, date_source: 'source_record'};
}

export const publicWorkDateLabel = (card) => card.date_source === 'official_release' ? '官方發售日' : '來源檔收錄';
