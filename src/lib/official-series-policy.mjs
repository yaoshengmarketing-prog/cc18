// Optional official-series context for a series page (data/official-series/*.json).
// It never changes which works a series page lists; it only explains how the
// site's published-work count relates to the studio's official list.
export const OFFICIAL_SERIES_SCHEMA_VERSION = 1;
const isDate = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};
const nonEmpty = (value) => typeof value === 'string' && value.trim().length > 0;

export function validateOfficialSeries(record, label = 'official series') {
  const fail = (message) => { throw new Error(`${label}: ${message}`); };
  if (!record || typeof record !== 'object') fail('must be an object');
  if (record.schema_version !== OFFICIAL_SERIES_SCHEMA_VERSION) fail('schema_version must be 1');
  if (!/^cc18\.tv:series:[1-9][0-9]*$/u.test(record.stable_series_id ?? '')) fail('invalid stable_series_id');
  for (const key of ['studio', 'official_name', 'entry_count_scope']) if (!nonEmpty(record[key])) fail(`${key} is required`);
  if (!/^https:\/\//u.test(record.official_url ?? '')) fail('official_url must be https');
  if (!Number.isInteger(record.official_entry_count) || record.official_entry_count < 1) fail('official_entry_count must be a positive integer');
  if (!isDate(record.checked_at)) fail('checked_at must be YYYY-MM-DD');
  if (!Array.isArray(record.list_pages) || record.list_pages.some((page) => !nonEmpty(page))) fail('list_pages must be a string array');
  if (!Array.isArray(record.examples)) fail('examples must be an array');
  for (const item of record.examples) {
    if (!/^[A-Z]+\d*-\d+$/u.test(item?.code ?? '')) fail('example code is invalid');
    if (!/^https:\/\//u.test(item.url ?? '') || !isDate(item.release_date) || !nonEmpty(item.note)) fail(`example ${item.code} needs https url, release_date and note`);
  }
  return record;
}
