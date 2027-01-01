// Official facts (title_ja, Japanese performer names, per-version dates, runtime,
// director, official series) are stored per work in data/official-facts/<ID>.json.
// They never replace source-record dates: the page shows both and labels each.
import {validateCoverRating} from './cover-rating-policy.mjs';

export const OFFICIAL_FACTS_SCHEMA_VERSION = 1;
export const OFFICIAL_DATE_TYPES = ['dvd_release', 'distribution_start', 'official_release'];
export const OFFICIAL_PENDING_FIELDS = ['title_ja', 'performers_ja', 'dates', 'runtimes', 'director', 'series'];

const isDate = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};
const nonEmpty = (value) => typeof value === 'string' && value.trim().length > 0;

export function normalizePerformerName(name) {
  return String(name ?? '').normalize('NFKC').replace(/\s+/gu, ' ').trim();
}

export function performerNameBase(name) {
  return normalizePerformerName(name).replace(/[（(][^（）()]*[）)]$/u, '').trim();
}

export function isRedundantPerformerName(name, existing = []) {
  const normalized = normalizePerformerName(name);
  if (!normalized) return true;
  const others = existing.map(normalizePerformerName).filter(Boolean);
  if (others.includes(normalized)) return true;
  const base = performerNameBase(normalized);
  if (base !== normalized && others.includes(base)) return true;
  const alias = normalized.match(/[（(]([^（）()]*)[）)]$/u)?.[1]?.trim();
  if (alias && others.includes(alias)) return true;
  if (others.some((item) => item.match(/[（(]([^（）()]*)[）)]$/u)?.[1]?.trim() === normalized)) return true;
  const parts = normalized.split(' ').filter(Boolean);
  if (parts.length >= 2 && parts.every((part) => others.includes(part) || others.some((item) => performerNameBase(item) === part))) {
    return true;
  }
  return false;
}

// Preferred names (studio official signatures) come first. Incoming FANZA or
// source-file spellings are skipped when they only repeat an official name,
// add a parenthetical alias, or concatenate names already listed.
export function mergePerformerNames(preferred = [], incoming = []) {
  const list = [];
  const add = (raw) => {
    const name = normalizePerformerName(raw);
    if (!name || isRedundantPerformerName(name, list)) return;
    const aliasIndex = list.findIndex((item) => performerNameBase(item) === name && item !== name);
    if (aliasIndex >= 0) {
      list[aliasIndex] = name;
      return;
    }
    list.push(name);
  };
  for (const name of preferred) add(name);
  for (const name of incoming) add(name);
  return dropConcatenatedPerformerNames(list);
}

// 2026-12-05：官方資料把兩位演員連在一起寫成一個「名字」（例如「要 結愛 相沢 澪」）會讓頁面出現對不上演員頁的連結（SDAB-358），這種項目一律丟掉。
export function dropConcatenatedPerformerNames(list) {
  const squash = (s) => String(s).replace(/\s+/g, '');
  const normalizedNames = new Set(list.map(normalizePerformerName));
  return list.filter((name, index) => {
    if (/[/／]/u.test(name)) {
      const parts = name.split(/[/／]/u).map(normalizePerformerName);
      return !parts.every((part) => part && normalizedNames.has(part));
    }
    if (!/\s/.test(name)) return true;
    const others = list.filter((_, i) => i !== index).map(squash).filter(Boolean);
    if (others.length < 2) return true;
    const whole = squash(name);
    return !(others.length === others.filter((o) => whole.includes(o)).length && others.join('').length === whole.length);
  });
}

export function validateOfficialFacts(facts, id) {
  const fail = (message) => { throw new Error(`${id}: official facts ${message}`); };
  if (!facts || typeof facts !== 'object') fail('must be an object');
  if (facts.schema_version !== OFFICIAL_FACTS_SCHEMA_VERSION) fail('schema_version must be 1');
  if (facts.id !== id) fail(`id mismatch (${facts.id})`);
  if (!isDate(facts.checked_at)) fail('checked_at must be YYYY-MM-DD');
  if (!Array.isArray(facts.sources) || facts.sources.length === 0) fail('requires at least one source');
  for (const source of facts.sources) {
    if (!nonEmpty(source?.label) || !/^https:\/\//u.test(source?.url ?? '') || !isDate(source?.checked_at)) {
      fail('every source needs label, https url and checked_at');
    }
  }
  const sourceIndex = (value, where) => {
    if (!Number.isInteger(value) || value < 0 || value >= facts.sources.length) fail(`${where} has an invalid source index`);
  };
  if (facts.title_ja !== null && !nonEmpty(facts.title_ja)) fail('title_ja must be a string or null');
  if (facts.maker !== undefined && facts.maker !== null && !nonEmpty(facts.maker)) fail('maker must be a non-empty string or null');
  if (facts.withheld_fields !== undefined) {
    if (!Array.isArray(facts.withheld_fields) || facts.withheld_fields.some((field) => !OFFICIAL_PENDING_FIELDS.includes(field))) {
      fail('withheld_fields has unsupported fields');
    }
  }
  const withheld = new Set(facts.withheld_fields ?? []);
  if (withheld.has('title_ja') && facts.title_ja) fail('withheld title_ja must be null');
  if (!Array.isArray(facts.performers_ja) || facts.performers_ja.some((name) => !nonEmpty(name))) fail('performers_ja must be a string array');
  {
    const normalized = facts.performers_ja.map(normalizePerformerName);
    if (new Set(normalized).size !== normalized.length) {
      fail('performers_ja must not include the same name twice');
    }
    for (const [index, name] of normalized.entries()) {
      const parts = name.split(' ').filter(Boolean);
      const others = normalized.filter((_, otherIndex) => otherIndex !== index);
      if (parts.length >= 2 && parts.every((part) => others.includes(part))) {
        fail('performers_ja must not include a concatenated entry that only repeats other names');
      }
      const baseName = name.replace(/[（(][^（）()]*[）)]$/u, '').trim();
      if (baseName && baseName !== name && others.includes(baseName)) {
        fail('performers_ja must not list a name together with the same name plus a parenthetical alias');
      }
      const alias = name.match(/[（(]([^（）()]*)[）)]$/u)?.[1]?.trim();
      if (alias && others.includes(alias)) {
        fail('performers_ja must not list a name together with the same name plus a parenthetical alias');
      }
    }
  }
  if (facts.performers_status !== undefined && !['listed', 'unlisted', 'pending'].includes(facts.performers_status)) {
    fail('performers_status must be listed, unlisted or pending');
  }
  if (facts.performers_status === 'listed' && facts.performers_ja.length === 0) fail('listed performers_status requires performers_ja');
  if (facts.performers_status === 'unlisted' && facts.performers_ja.length > 0) fail('unlisted performers_status requires empty performers_ja');
  if (!Array.isArray(facts.dates)) fail('dates must be an array');
  for (const entry of facts.dates) {
    if (!OFFICIAL_DATE_TYPES.includes(entry?.type)) fail(`unsupported date type ${entry?.type}`);
    if (!isDate(entry.value)) fail(`invalid date ${entry.value}`);
    if (!nonEmpty(entry.label)) fail('date label is required');
    sourceIndex(entry.source, 'date');
  }
  if (!Array.isArray(facts.runtimes)) fail('runtimes must be an array');
  for (const entry of facts.runtimes) {
    if (!nonEmpty(entry?.version) || !Number.isInteger(entry.minutes) || entry.minutes <= 0) fail('invalid runtime entry');
    sourceIndex(entry.source, 'runtime');
  }
  const FIELD_STATUS = ['listed', 'unlisted', 'pending'];
  for (const field of ['director', 'series']) {
    const status = facts[`${field}_status`];
    if (!FIELD_STATUS.includes(status)) fail(`${field}_status must be listed, unlisted or pending`);
    if (status === 'listed' ? !nonEmpty(facts[field]) : facts[field] !== null) fail(`${field} value does not match ${field}_status`);
  }
  if (!Array.isArray(facts.catalog_codes)) fail('catalog_codes must be an array');
  if (!Array.isArray(facts.pending) || facts.pending.some((field) => !OFFICIAL_PENDING_FIELDS.includes(field))) fail('pending has unsupported fields');
  // A field marked pending must really be empty, and an empty field must be marked pending.
  const empties = {
    title_ja: !facts.title_ja && !withheld.has('title_ja'),
    performers_ja: facts.performers_ja.length === 0 && facts.performers_status !== 'unlisted',
    dates: facts.dates.length === 0,
    runtimes: facts.runtimes.length === 0,
    director: facts.director_status === 'pending',
    series: facts.series_status === 'pending',
  };
  for (const [field, empty] of Object.entries(empties)) {
    if (empty !== facts.pending.includes(field)) fail(`pending list is inconsistent for ${field}`);
  }
  if (facts.fetch_status !== undefined && !['read', 'unreadable'].includes(facts.fetch_status)) {
    fail('fetch_status must be read, unreadable, or omitted');
  }
  if (facts.unreadable_reason !== undefined && typeof facts.unreadable_reason !== 'string') {
    fail('unreadable_reason must be a string if present');
  }
  if (facts.fetch_status === 'unreadable' && !(typeof facts.unreadable_reason === 'string' && facts.unreadable_reason.trim())) {
    fail('unreadable facts need unreadable_reason');
  }
  if (facts.cover_comparison !== undefined) validateCoverRating(facts.cover_comparison, facts);

  return facts;
}

