import {parsePerformerStableId} from './performer-url.mjs';

const RECORD_STATUSES = new Set([
  'VERIFIED_TW_MARKET', 'VERIFIED_ORTHOGRAPHIC', 'SOURCE_NAME_UNCHANGED',
  'SOURCE_TITLE_ALIAS_ONLY', 'SOURCE_ATTESTED', 'UNVERIFIED', 'SOURCE_NAME_FALLBACK',
]);
const ALIAS_TYPES = new Set([
  'SOURCE_TITLE_ALIAS', 'OFFICIAL_JA_NAME', 'VERIFIED_TW_MARKET_NAME',
  'VERIFIED_FORMER_STAGE_NAME', 'ATTESTED_VARIANT',
]);
const PILOT_ALIAS_TYPES = new Set(['OFFICIAL_JA_NAME', 'VERIFIED_FORMER_STAGE_NAME', 'ATTESTED_VARIANT']);
const text = (value, label, {nullable = false} = {}) => {
  if (nullable && value === null) return null;
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${label} must be a non-empty string${nullable ? ' or null' : ''}`);
  return value.trim();
};
const equivalentName = (left, right) => (
  typeof left === 'string' && typeof right === 'string' && left.normalize('NFKC') === right.normalize('NFKC')
);

export function publicPerformerAliases(primaryName, aliases, profile, encyclopediaAliases = []) {
  const seen = new Set([primaryName.normalize('NFKC')]);
  const sourcedProfileNames = profile?.name_source ? [
    {name: profile.name_ja, type: 'PROFILE_JA_NAME'},
    {name: profile.name_romaji, type: 'PROFILE_ROMAJI'},
  ] : [];
  return [
    // Localization aliases have already passed the type, status and provenance checks.
    ...aliases.filter(({searchable, search_only}) => searchable === true && search_only !== true),
    ...sourcedProfileNames,
    ...encyclopediaAliases,
  ].filter(({name}) => {
    if (!name) return false;
    const key = name.normalize('NFKC');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).map(({name, type}) => ({name, type}));
}


const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/u;
const YEAR_MONTH_PATTERN = /^\d{4}-\d{2}$/u;
const DATE_TYPES = new Set(['dvd_release', 'distribution_start', 'official_release']);
const httpsUrl = (value, label) => {
  const raw = text(value, label);
  let url;
  try { url = new URL(raw); } catch { throw new Error(`${label} must be an absolute URL`); }
  if (url.protocol !== 'https:') throw new Error(`${label} must use https`);
  return raw;
};
const optionalDate = (value, pattern, label) => {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string' || !pattern.test(value)) throw new Error(`${label} must match ${pattern}`);
  return value;
};
const profileSource = (source, label) => ({
  label: text(source?.label, `${label} label`),
  url: httpsUrl(source?.url, `${label} url`),
  ...(source?.checked_at === undefined ? {} : {checked_at: optionalDate(source.checked_at, DATE_PATTERN, `${label} checked_at`)}),
});

// Optional, source-attributed profile facts, kept in data/localization/performer-profiles.json
// (keyed by stable actor ID) so they never alter identity, display names or the Search index. Every fact needs its own public source URL;
// unknown values stay null and are rendered as "pending", never guessed.
export const validatePerformerProfile = (profile, id) => {
  if (profile === undefined || profile === null) return null;
  if (typeof profile !== 'object' || Array.isArray(profile)) throw new Error(`${id}: profile must be an object`);
  const out = {
    name_ja: text(profile.name_ja ?? null, `${id} profile.name_ja`, {nullable: true}),
    name_romaji: text(profile.name_romaji ?? null, `${id} profile.name_romaji`, {nullable: true}),
    name_source: profile.name_source ? profileSource(profile.name_source, `${id} profile.name_source`) : null,
    debut: null,
    debut_work: null,
    exclusive_studio: null,
    checked_at: optionalDate(profile.checked_at, DATE_PATTERN, `${id} profile.checked_at`),
  };
  if ((out.name_ja || out.name_romaji) && !out.name_source) throw new Error(`${id}: profile names require name_source`);
  if (profile.debut) {
    const debut = profile.debut;
    out.debut = {
      year_month: optionalDate(debut.year_month, YEAR_MONTH_PATTERN, `${id} profile.debut.year_month`),
      studio: text(debut.studio ?? null, `${id} profile.debut.studio`, {nullable: true}),
      source: profileSource(debut.source, `${id} profile.debut.source`),
    };
    if (!out.debut.year_month) throw new Error(`${id}: profile.debut requires year_month`);
  }
  if (profile.debut_work) {
    const work = profile.debut_work;
    const type = text(work.release_date_type, `${id} profile.debut_work.release_date_type`);
    if (!DATE_TYPES.has(type)) throw new Error(`${id}: unsupported debut_work release_date_type ${type}`);
    out.debut_work = {
      catalog_code: text(work.catalog_code, `${id} profile.debut_work.catalog_code`),
      title_ja: text(work.title_ja ?? null, `${id} profile.debut_work.title_ja`, {nullable: true}),
      release_date: optionalDate(work.release_date, DATE_PATTERN, `${id} profile.debut_work.release_date`),
      release_date_type: type,
      source: profileSource(work.source, `${id} profile.debut_work.source`),
      cross_checks: (work.cross_checks ?? []).map((item, index) => profileSource(item, `${id} profile.debut_work.cross_checks[${index}]`)),
    };
  }
  if (profile.exclusive_studio) {
    const studio = profile.exclusive_studio;
    out.exclusive_studio = {
      name: text(studio.name, `${id} profile.exclusive_studio.name`),
      from: optionalDate(studio.from ?? null, YEAR_MONTH_PATTERN, `${id} profile.exclusive_studio.from`),
      to: optionalDate(studio.to ?? null, YEAR_MONTH_PATTERN, `${id} profile.exclusive_studio.to`),
      source: profileSource(studio.source, `${id} profile.exclusive_studio.source`),
    };
  }
  const sourcedText = (item, label) => {
    if (item === null || item === undefined) return null;
    const value = text(item.value, `${label} value`);
    return {value, source: profileSource(item.source, `${label} source`)};
  };
  const sourcedInt = (item, label) => {
    if (item === null || item === undefined) return null;
    if (!Number.isInteger(item.value) || item.value <= 0) throw new Error(`${label} value must be a positive integer`);
    return {value: item.value, source: profileSource(item.source, `${label} source`)};
  };
  const sourcedDate = (item, label) => {
    if (item === null || item === undefined) return null;
    const value = optionalDate(item.value, DATE_PATTERN, `${label} value`);
    if (!value) throw new Error(`${label} requires value`);
    return {value, source: profileSource(item.source, `${label} source`)};
  };
  const sourcedList = (item, label) => {
    if (item === null || item === undefined) return null;
    if (!Array.isArray(item.values) || item.values.length === 0) throw new Error(`${label} values must be a non-empty array`);
    return {
      values: item.values.map((value, index) => text(value, `${label} values[${index}]`)),
      source: profileSource(item.source, `${label} source`),
    };
  };
  // Official public biography facts only. Age is stored only when the source
  // itself publishes a numeric age; never compute age from birth_date.
  out.birth_date = sourcedDate(profile.birth_date, `${id} profile.birth_date`);
  out.age = sourcedInt(profile.age, `${id} profile.age`);
  out.birthplace = sourcedText(profile.birthplace, `${id} profile.birthplace`);
  out.height_cm = sourcedInt(profile.height_cm, `${id} profile.height_cm`);
  out.bust_cm = sourcedInt(profile.bust_cm, `${id} profile.bust_cm`);
  out.waist_cm = sourcedInt(profile.waist_cm, `${id} profile.waist_cm`);
  out.hip_cm = sourcedInt(profile.hip_cm, `${id} profile.hip_cm`);
  out.cup = sourcedText(profile.cup, `${id} profile.cup`);
  out.hobbies = sourcedList(profile.hobbies, `${id} profile.hobbies`);
  if (profile.name_change) {
    const change = profile.name_change;
    const when = optionalDate(change.date, DATE_PATTERN, `${id} profile.name_change date`);
    if (!when) throw new Error(`${id}: profile.name_change requires a date`);
    out.name_change = {
      date: when,
      from: text(change.from, `${id} profile.name_change from`),
      to: text(change.to, `${id} profile.name_change to`),
      sources: change.sources.map((source, index) => profileSource(source, `${id} profile.name_change sources[${index}]`)),
    };
    if (!out.name_change.sources.length) throw new Error(`${id}: profile.name_change requires sources`);
  }
  if (out.age && !profile.age?.source) throw new Error(`${id}: profile.age requires a source`);
  return out;
};

export const validatePerformerLocalizationRecord = (record) => {
  const id = record?.source_actor_id;
  parsePerformerStableId(id);
  const sourceName = text(record.source_name, `${id} source_name`);
  const nameJa = text(record.name_ja, `${id} name_ja`, {nullable: true});
  const displayNameZhTw = text(record.display_name_zh_tw, `${id} display_name_zh_tw`, {nullable: true});
  if (!RECORD_STATUSES.has(record.verification_status)) throw new Error(`${id}: unsupported verification status`);
  if (record.verification_status === 'SOURCE_NAME_FALLBACK' && nameJa !== null) {
    throw new Error(`${id}: SOURCE_NAME_FALLBACK requires an unset name_ja`);
  }
  if (displayNameZhTw !== null && !['VERIFIED_TW_MARKET', 'VERIFIED_ORTHOGRAPHIC'].includes(record.verification_status)) {
    throw new Error(`${id}: display_name_zh_tw is not backed by an approved verification status`);
  }
  if (!Array.isArray(record.source_references) || record.source_references.length === 0) {
    throw new Error(`${id}: source_references must be a non-empty array`);
  }
  if (!Array.isArray(record.aliases)) throw new Error(`${id}: aliases must be an array`);
  if (record.source_name_variants !== undefined && !Array.isArray(record.source_name_variants)) {
    throw new Error(`${id}: source_name_variants must be an array`);
  }
  const sourceNameVariants = (record.source_name_variants ?? []).map((name) => text(name, `${id} source name variant`));
  if (sourceNameVariants.includes(sourceName) || new Set(sourceNameVariants).size !== sourceNameVariants.length) {
    throw new Error(`${id}: source_name_variants must be distinct from the canonical source name and each other`);
  }
  const primaryDisplayName = displayNameZhTw ?? nameJa ?? sourceName;
  const aliasNames = new Map();
  const baseNames = [
    ['source_name', sourceName],
    ['name_ja', nameJa],
    ['display_name_zh_tw', displayNameZhTw],
  ].filter(([, value]) => value !== null);
  const aliases = record.aliases.map((alias) => {
    const name = text(alias?.name, `${id} alias name`);
    const type = text(alias?.type, `${id} alias type`);
    if (!ALIAS_TYPES.has(type)) throw new Error(`${id}: unknown alias type ${type}`);
    const normalizedAlias = name.normalize('NFKC');
    if (aliasNames.has(normalizedAlias)) throw new Error(`${id}: duplicate or NFKC-conflicting alias ${name}`);
    aliasNames.set(normalizedAlias, type);
    if (typeof alias.searchable !== 'boolean') throw new Error(`${id}: alias ${name} requires boolean searchable`);
    const displayAsPrimary = alias.display_as_primary ?? false;
    if (typeof displayAsPrimary !== 'boolean') throw new Error(`${id}: alias ${name} has invalid display_as_primary`);
    if (displayAsPrimary === true) throw new Error(`${id}: alias ${name} cannot be a primary display name`);
    const trialAlias = alias.alias_seo_trial === true;
    const hasProvenance = Array.isArray(alias.source_references) && alias.source_references.length > 0
      && alias.source_references.every((ref) => typeof ref === 'string' && ref.trim() !== '');
    if (trialAlias && (!PILOT_ALIAS_TYPES.has(type) || alias.searchable !== true || !hasProvenance)) {
      throw new Error(`${id}: trial alias ${name} requires a supported type and searchable provenance`);
    }
    const allowedBaseMirror = (type === 'OFFICIAL_JA_NAME' && equivalentName(name, nameJa))
      || (type === 'VERIFIED_TW_MARKET_NAME' && equivalentName(name, displayNameZhTw));
    const allowedSourceMirror = trialAlias && ['OFFICIAL_JA_NAME', 'VERIFIED_FORMER_STAGE_NAME'].includes(type);
    for (const [field, baseName] of baseNames) {
      if (!equivalentName(name, baseName)) continue;
      // A documented spelling can also be the source's exact credit, including an old name.
      if (!allowedBaseMirror && !(field === 'source_name' && allowedSourceMirror)) {
        throw new Error(`${id}: alias ${name} conflicts with ${field}`);
      }
    }
    if (type === 'SOURCE_TITLE_ALIAS') {
      // Stored source-title spellings are public aliases only with attested provenance.
      if (alias.verification_status !== 'SOURCE_ATTESTED' || alias.searchable !== true
        || !hasProvenance) {
        throw new Error(`${id}: source-title alias requires attested, searchable, non-primary provenance`);
      }
    } else if (type === 'OFFICIAL_JA_NAME') {
      if (!['VERIFIED_ORTHOGRAPHIC', 'VERIFIED_TW_MARKET'].includes(alias.verification_status)) {
        throw new Error(`${id}: OFFICIAL_JA_NAME requires an approved verification status`);
      }
    } else if (type === 'VERIFIED_TW_MARKET_NAME') {
      if (alias.verification_status !== 'VERIFIED_TW_MARKET') {
        throw new Error(`${id}: VERIFIED_TW_MARKET_NAME requires VERIFIED_TW_MARKET`);
      }
    } else if (type === 'VERIFIED_FORMER_STAGE_NAME') {
      if (alias.verification_status !== 'VERIFIED_TW_MARKET' || alias.searchable !== true) {
        throw new Error(`${id}: former stage name must remain searchable and non-primary`);
      }
    } else if (type === 'ATTESTED_VARIANT') {
      if (alias.verification_status !== 'SOURCE_ATTESTED' || alias.searchable !== true || !hasProvenance) {
        throw new Error(`${id}: attested variant requires searchable, non-primary provenance`);
      }
    }
    return {...alias, name, type, display_as_primary: displayAsPrimary,
      schema_eligible: alias.searchable === true && alias.search_only !== true && !equivalentName(name, primaryDisplayName)};
  });
  return {
    ...record,
    source_name: sourceName,
    name_ja: nameJa,
    display_name_zh_tw: displayNameZhTw,
    aliases,
    source_name_variants: sourceNameVariants,
    primary_display_name: primaryDisplayName,
    schema_alternate_names: publicPerformerAliases(primaryDisplayName, aliases).map(({name}) => name),
  };
};

export const buildPerformerLocalizationMap = (localization) => {
  if (!Array.isArray(localization?.performers)) throw new Error('Performer localization performers must be an array');
  const result = new Map();
  for (const raw of localization.performers) {
    const record = validatePerformerLocalizationRecord(raw);
    if (result.has(record.source_actor_id)) throw new Error(`Duplicate performer source actor ID: ${record.source_actor_id}`);
    result.set(record.source_actor_id, record);
  }
  return result;
};

export const resolvePerformerDisplayRecord = ({stablePerformerId, sourceName, localizations}) => {
  parsePerformerStableId(stablePerformerId);
  const canonicalSourceName = text(sourceName, `${stablePerformerId} source_name`);
  const localized = localizations.get(stablePerformerId);
  if (localized) {
    if (localized.source_name === canonicalSourceName) return localized;
    const recordedVariant = localized.source_name_variants?.includes(canonicalSourceName)
      || localized.approved_names?.display_name_zh_tw === canonicalSourceName
      || localized.display_name_zh_tw === canonicalSourceName
      || (localized.approved_names?.aliases ?? []).some((alias) =>
        alias.name === canonicalSourceName && alias.search_only !== true
        && alias.source_references?.length > 0
        && ['SOURCE_ATTESTED', 'VERIFIED_ORTHOGRAPHIC', 'VERIFIED_TW_MARKET'].includes(alias.verification_status));
    if (recordedVariant) {
      return {
        ...localized,
        source_name: canonicalSourceName,
        primary_display_name: localized.display_name_zh_tw ?? localized.name_ja ?? canonicalSourceName,
      };
    }
    throw new Error(`${stablePerformerId}: localization source_name differs from the source relation`);
  }
  return {
    source_actor_id: stablePerformerId,
    source_name: canonicalSourceName,
    name_ja: null,
    display_name_zh_tw: null,
    aliases: [],
    verification_status: 'SOURCE_NAME_FALLBACK',
    source_references: [],
    primary_display_name: canonicalSourceName,
    schema_alternate_names: [],
  };
};

export const buildPerformerProfileMap = (profiles) => {
  if (!Array.isArray(profiles?.profiles)) throw new Error('Performer profiles must contain a profiles array');
  const result = new Map();
  for (const raw of profiles.profiles) {
    const id = raw?.source_actor_id;
    parsePerformerStableId(id);
    if (result.has(id)) throw new Error(`Duplicate performer profile: ${id}`);
    const {source_actor_id: _id, ...body} = raw;
    result.set(id, validatePerformerProfile(body, id));
  }
  return result;
};
