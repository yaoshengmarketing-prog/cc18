import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {loadLegacyMovieCardCatalog, loadPublishedMovieCardCatalog} from './movie-master.mjs';
import {
  parsePerformerSourceUrl,
  parsePerformerStableId,
  performerHref,
  performerRouteSegment,
  performerStableIdFromSourceId,
} from './performer-url.mjs';
import {
  buildPerformerLocalizationMap, buildPerformerProfileMap, publicPerformerAliases, resolvePerformerDisplayRecord,
} from './performer-localization-policy.mjs';
import {
  validateCanonicalMovieIdentity,
  validateCanonicalMovieMasterIndexEntries,
  validateCanonicalMovieMasterIndexEntry,
  validateMovieMasterAgainstIndexEntry,
} from './movie-master-identity.mjs';
import {batchThreeProtectedPaths} from './batch-three-protection.mjs';
import {buildApprovedPerformerTitleNames} from './performer-title-name.mjs';
import {resolveProjectRoot} from './project-root.mjs';
import {allowsWorkSeoNames} from './work-display-titles.mjs';
import {encyclopediaIndexDecision, loadPerformerEncyclopedias, validatePerformerEncyclopedia} from './performer-encyclopedia.mjs';

const root = resolveProjectRoot();
const readJson = async (path) => JSON.parse(await readFile(resolve(root, path), 'utf8'));

// These existing credit rows suppress trial spellings already shown with the work.
// Public alias eligibility is calculated independently for every performer.
const legacyCreditAliasIds = new Set([
  'cc18.tv:actor:46711', 'cc18.tv:actor:44598', 'cc18.tv:actor:30283',
  'cc18.tv:actor:30287', 'cc18.tv:actor:28382',
]);

const requireText = (value, label) => {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${label} must be a non-empty string`);
  return value;
};

const assertUniqueMovieIds = (masters) => {
  const rawIds = [];
  for (const master of masters) {
    const code = master.source?.catalog_code ?? 'unknown catalog';
    const id = master.stable_movie_id;
    validateCanonicalMovieIdentity({stableMovieId: id, catalogCode: code, label: code});
    rawIds.push([id, code]);
  }
  const seen = new Map();
  for (const [id, code] of rawIds) {
    if (seen.has(id)) throw new Error(`Duplicate stable_movie_id ${id}: ${seen.get(id)} and ${code}`);
    seen.set(id, code);
  }
};

const assertUniquePerformerRecords = (records, idKey, label) => {
  const ids = [];
  for (const record of records) {
    const id = record?.[idKey];
    parsePerformerStableId(id);
    ids.push(id);
  }
  const seen = new Set();
  for (const id of ids) {
    if (seen.has(id)) throw new Error(`Duplicate ${label} performer ID ${id}`);
    seen.add(id);
  }
};

const sameOrderedValues = (actual, expected) => (
  actual.length === expected.length && actual.every((value, index) => value === expected[index])
);

const sameUniqueValues = (actual, expected, label) => {
  if (!Array.isArray(actual)) throw new Error(`${label} must be an array`);
  for (const [position, value] of actual.entries()) {
    if (actual.indexOf(value) !== position) throw new Error(`${label} contains duplicate ${value}`);
  }
  return actual.length === expected.length && actual.every((value) => expected.includes(value));
};

export const performerIndexDecision = (publicWorkCount) => {
  if (!Number.isInteger(publicWorkCount) || publicWorkCount < 1) {
    throw new Error('Performer records require at least one public work');
  }
  return publicWorkCount >= 2
    ? {decision: 'INDEX_READY', reason: 'HAS_MULTIPLE_PUBLIC_WORKS'}
    : {decision: 'NOINDEX_THIN', reason: 'ONLY_ONE_PUBLIC_WORK'};
};

export const addPerformerMetadataIdentityLabels = (performers) => {
  const normalizedCounts = new Map();
  for (const performer of performers) {
    const normalized = requireText(
      performer.primary_display_name,
      `${performer.stable_performer_id} primary display name`,
    ).normalize('NFKC');
    normalizedCounts.set(normalized, (normalizedCounts.get(normalized) ?? 0) + 1);
  }
  return performers.map((performer) => ({
    ...performer,
    metadata_identity_label: normalizedCounts.get(performer.primary_display_name.normalize('NFKC')) > 1
      ? `${performer.primary_display_name}（${performer.stable_performer_id}）`
      : performer.primary_display_name,
  }));
};

export const validatePublicPerformerIndexEntry = (card, entry, master) => {
  const entryIdentity = validateCanonicalMovieMasterIndexEntry(entry);
  const cardIdentity = validateCanonicalMovieIdentity({
    stableMovieId: card?.stable_movie_id,
    catalogCode: card?.catalog_code,
    label: card?.catalog_code ?? 'Public performer card',
  });
  if (entryIdentity.stableMovieId !== cardIdentity.stableMovieId
    || entryIdentity.catalogCode !== cardIdentity.catalogCode) {
    throw new Error(`${card.catalog_code}: public card/index/Movie Master identity or canonical path mismatch`);
  }
  if (master !== undefined) validateMovieMasterAgainstIndexEntry(entry, master);
  return true;
};

export function buildPerformerCatalog({cards, masters, localization, searchIndex, profiles = {profiles: []}, encyclopedias = [], preservePerformerNames = false}) {
  if (!Array.isArray(cards) || !Array.isArray(masters)
    || !Array.isArray(localization?.performers) || !Array.isArray(searchIndex?.performers)) {
    throw new Error('Performer catalog inputs are incomplete');
  }

  assertUniqueMovieIds(cards.map((card) => ({stable_movie_id: card.stable_movie_id, source: {catalog_code: card.catalog_code}})));
  assertUniquePerformerRecords(localization.performers, 'source_actor_id', 'localization');
  assertUniquePerformerRecords(searchIndex.performers, 'stable_actor_id', 'Search');
  const publicMasters = cards.map((card) => {
    const matches = masters.filter(({stable_movie_id: id}) => id === card.stable_movie_id);
    if (matches.length !== 1) throw new Error(`Public card ${card.catalog_code} requires exactly one matching Movie Master`);
    const master = matches[0];
    if (master.source?.catalog_code !== card.catalog_code) throw new Error(`${card.catalog_code}: public card/Movie Master identity mismatch`);
    return master;
  });
  assertUniqueMovieIds(publicMasters);

  for (const master of publicMasters) {
    const code = master.source.catalog_code;
    const relations = master.source?.performer_relations ?? [];
    const display = master.display?.performers ?? [];
    if (!Array.isArray(relations) || !Array.isArray(display)) throw new Error(`${code}: performer projections must be arrays`);
    const relationIds = [];
    for (const relation of relations) {
      if (relation.source_type !== 'actor') throw new Error(`${code}: performer relation source_type must be actor`);
      requireText(relation.source_name, `${code} performer relation source_name`);
      const parsedUrl = parsePerformerSourceUrl(relation.source_url);
      const sourceId = parsedUrl.sourceId;
      if (relation.source_id !== sourceId) throw new Error(`${code}: performer relation source ID mismatch`);
      const expectedStableId = performerStableIdFromSourceId(sourceId);
      parsePerformerStableId(relation.stable_source_id);
      if (relation.stable_source_id !== expectedStableId) throw new Error(`${code}: performer relation identity mismatch ${relation.stable_source_id}`);
      if (parsedUrl.stableId !== relation.stable_source_id) {
        throw new Error(`${code}: performer relation URL/identity mismatch ${relation.stable_source_id}`);
      }
      relationIds.push(relation.stable_source_id);
    }
    const relationSeen = new Set();
    for (const id of relationIds) {
      if (relationSeen.has(id)) throw new Error(`${code}: duplicate typed performer relation ${id}`);
      relationSeen.add(id);
    }
    const displayIds = display.map(({source_actor_id: id}) => {
      parsePerformerStableId(id);
      return id;
    });
    if (!sameOrderedValues(displayIds, relationIds)) throw new Error(`${code}: display performer order/identity differs from typed relations`);
  }

  const localizationById = buildPerformerLocalizationMap(localization);
  const approvedNames = buildApprovedPerformerTitleNames(localization);
  const approvedChinese = (id) => approvedNames.get(id)?.display_name_zh_tw ?? localizationById.get(id)?.display_name_zh_tw;
  const encyclopediaById = new Map();
  const publishedCodes = new Set(cards.map((card) => card.catalog_code.toUpperCase()));
  for (const raw of encyclopedias) {
    const encyclopedia = validatePerformerEncyclopedia(raw);
    const id = encyclopedia.stable_performer_id;
    if (encyclopediaById.has(id)) throw new Error(`Duplicate encyclopedia performer ID ${id}`);
    encyclopediaById.set(id, {
      ...encyclopedia,
      on_site_codes: [...publishedCodes].filter((code) => encyclopedia.filmography.some((work) => work.code === code)),
    });
  }
  const profileById = buildPerformerProfileMap(profiles);
  const searchById = new Map(searchIndex.performers.map((record) => [record.stable_actor_id, record]));
  const masterById = new Map(publicMasters.map((master) => [master.stable_movie_id, master]));
  const performerWorks = new Map();
  const typedWorkIds = [];
  const rawOnlyWorkIds = [];
  const noPerformerDataWorkIds = [];

  for (const card of cards) {
    const master = masterById.get(card.stable_movie_id);
    const relations = master.source.performer_relations;
    const display = master.display.performers;
    if (!relations.length) {
      if ((master.source.raw_performer_names ?? []).length) rawOnlyWorkIds.push(card.stable_movie_id);
      else noPerformerDataWorkIds.push(card.stable_movie_id);
      continue;
    }
    typedWorkIds.push(card.stable_movie_id);
    for (const [index, relation] of relations.entries()) {
      const id = relation.stable_source_id;
      const localized = resolvePerformerDisplayRecord({
        stablePerformerId: id,
        sourceName: relation.source_name,
        localizations: localizationById,
      });
      const primary = localized.primary_display_name;
      requireText(primary, `${id} primary display name`);
      const actualDisplay = display[index];
      const expectedDisplay = {
        source_actor_id: id,
        name_ja: localized.name_ja,
        display_name_zh_tw: localized.display_name_zh_tw,
        display_name: primary,
        verification_status: localized.verification_status,
      };
      for (const [field, expected] of Object.entries(expectedDisplay)) {
        if (actualDisplay[field] !== expected) throw new Error(`${master.source.catalog_code}: display performer ${field} mismatch for ${id}`);
      }
      const works = performerWorks.get(id) ?? [];
      works.push(card);
      performerWorks.set(id, works);
    }
  }

  const relationIds = [...performerWorks.keys()];
  const searchIds = searchIndex.performers.map(({stable_actor_id: id}) => id);
  const missingSearchIds = relationIds.filter((id) => !searchIds.includes(id));
  const extraSearchIds = searchIds.filter((id) => !relationIds.includes(id));
  if (missingSearchIds.length || extraSearchIds.length) {
    throw new Error(`Search performer projection mismatch; missing=${missingSearchIds.join(',') || 'none'} extra=${extraSearchIds.join(',') || 'none'}`);
  }

  const performers = [];
  const legacyPageNames = new Map();
  const legacyAliasNames = new Map();
  for (const id of relationIds) {
    const relations = publicMasters
      .flatMap((master) => master.source.performer_relations)
      .filter(({stable_source_id: stableId}) => stableId === id);
    const search = searchById.get(id);
    if (!relations.some(({source_name: name}) => name === search.source_name)) {
      throw new Error(`${id}: Search source name is absent from typed performer relations`);
    }
    const localized = resolvePerformerDisplayRecord({
      stablePerformerId: id,
      sourceName: search.source_name,
      localizations: localizationById,
    });
    const primaryDisplayName = approvedChinese(id) ?? localized.primary_display_name;
    if (search.display_name !== primaryDisplayName
      || search.display_name_zh_tw !== (approvedChinese(id) ?? localized.display_name_zh_tw)
      || search.name_ja !== localized.name_ja
      || search.source_name !== localized.source_name) {
      throw new Error(`${id}: Search performer names differ from approved localization`);
    }
    const searchableAliases = localized.aliases.filter(({searchable}) => searchable === true)
      .map(({schema_eligible: _schemaEligible, ...alias}) => ({...alias}));
    const searchableAliasNames = searchableAliases.map(({name}) => name);
    if (!sameOrderedValues(search.searchable_aliases ?? [], searchableAliasNames)) {
      throw new Error(`${id}: Search aliases differ from approved localization`);
    }
    const publicWorks = performerWorks.get(id);
    const relatedMovieIds = publicWorks.map(({stable_movie_id: movieId}) => movieId);
    if (!sameUniqueValues(search.related_movie_ids, relatedMovieIds, `${id} Search related works`)) {
      throw new Error(`${id}: Search related works differ from typed performer relations`);
    }
    const sourceTitleAliases = searchableAliases.filter(({type}) => type === 'SOURCE_TITLE_ALIAS');
    const encyclopedia = encyclopediaById.get(id) ?? null;
    // The frozen page name may differ from the catalog's main display name.
    const legacyPageName = encyclopedia?.preserve_profile ? localized.primary_display_name
      : encyclopedia?.identity.frozen_page_name ?? encyclopedia?.identity.zh_main ?? localized.primary_display_name;
    legacyPageNames.set(id, legacyPageName);
    const pageName = preservePerformerNames || batchThreeProtectedPaths.has(performerHref(id))
      ? legacyPageName : approvedChinese(id) ?? legacyPageName;
    const profile = profileById.get(id) ?? null;
    const publicAliases = publicPerformerAliases(pageName, localized.aliases, profile, encyclopedia?.identity.aliases);
    legacyAliasNames.set(id, pageName === legacyPageName ? publicAliases.map(({name}) => name)
      : publicPerformerAliases(legacyPageName, localized.aliases, profile, encyclopedia?.identity.aliases).map(({name}) => name));
    const index = encyclopedia ? encyclopediaIndexDecision(encyclopedia) : performerIndexDecision(publicWorks.length);
    performers.push({
      stable_performer_id: id,
      route_segment: performerRouteSegment(id),
      href: performerHref(id),
      // frozen_page_name keeps an existing page's frozen title/H1 when the encyclopedia main name differs
      primary_display_name: pageName,
      legacy_display_name: pageName === legacyPageName ? undefined : legacyPageName,
      display_name_zh_tw: preservePerformerNames ? localized.display_name_zh_tw
        : approvedChinese(id) ?? localized.display_name_zh_tw,
      name_ja: localized.name_ja,
      source_name: localized.source_name,
      searchable_aliases: searchableAliases,
      source_title_aliases: sourceTitleAliases,
      public_aliases: publicAliases,
      schema_alternate_names: publicAliases.map(({name}) => name),
      ...(encyclopedia?.preserve_profile && {
        profile_alternate_names: publicPerformerAliases(pageName, localized.aliases, profile).map(({name}) => name),
      }),
      profile,
      encyclopedia,
      public_work_count: publicWorks.length,
      public_works: publicWorks,
      index_decision: index.decision,
      index_reason: index.reason,
    });
  }

  for (const [id, encyclopedia] of encyclopediaById) {
    if (performers.some((performer) => performer.stable_performer_id === id)) continue;
    const index = encyclopediaIndexDecision(encyclopedia);
    const publicAliases = publicPerformerAliases(encyclopedia.identity.zh_main, [], null, encyclopedia.identity.aliases);
    performers.push({
      stable_performer_id: id,
      route_segment: performerRouteSegment(id),
      href: performerHref(id),
      primary_display_name: (preservePerformerNames || batchThreeProtectedPaths.has(performerHref(id))
        ? null : approvedChinese(id)) ?? encyclopedia.identity.zh_main,
      display_name_zh_tw: preservePerformerNames ? encyclopedia.identity.zh_main
        : approvedChinese(id) ?? encyclopedia.identity.zh_main,
      name_ja: encyclopedia.identity.name_ja,
      source_name: encyclopedia.identity.name_ja,
      searchable_aliases: [], source_title_aliases: [],
      public_aliases: publicAliases, schema_alternate_names: publicAliases.map(({name}) => name),
      profile: null, encyclopedia, public_work_count: 0, public_works: [],
      index_decision: index.decision, index_reason: index.reason,
    });
  }

  for (const id of profileById.keys()) {
    if (!performers.some(({stable_performer_id: performerId}) => performerId === id)) throw new Error(`${id}: performer profile has no public performer`);
  }
  const performersWithMetadata = addPerformerMetadataIdentityLabels(performers);
  performersWithMetadata.sort((left, right) => (
    left.primary_display_name.localeCompare(right.primary_display_name, 'zh-Hant')
    || left.stable_performer_id.localeCompare(right.stable_performer_id, 'en')
  ));
  const performerById = new Map(performersWithMetadata.map((performer) => [performer.stable_performer_id, performer]));
  for (const performer of performersWithMetadata) {
    const coCounts = new Map();
    const studioCounts = new Map();
    for (const card of performer.public_works) {
      const master = masterById.get(card.stable_movie_id);
      for (const relation of master.source.performer_relations) {
        if (relation.stable_source_id !== performer.stable_performer_id) {
          coCounts.set(relation.stable_source_id, (coCounts.get(relation.stable_source_id) ?? 0) + 1);
        }
      }
      const studio = master.source.fac_relations?.[0];
      if (studio?.source_id && studio?.source_name) {
        const prior = studioCounts.get(studio.source_id) ?? {source_id: studio.source_id, name: studio.source_name, count: 0};
        if (prior.name !== studio.source_name) throw new Error(`${card.catalog_code}: conflicting studio name for ${studio.source_id}`);
        prior.count += 1;
        studioCounts.set(studio.source_id, prior);
      }
    }
    performer.co_performers = [...coCounts].map(([id, count]) => {
      const partner = performerById.get(id);
      if (!partner) throw new Error(`${performer.stable_performer_id}: unknown co-performer ${id}`);
      return {stable_performer_id: id, name: partner.primary_display_name, href: partner.href, count};
    }).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-Hant'));
    performer.frequent_studios = [...studioCounts.values()].filter(({count}) => count >= 2)
      .map((studio) => ({...studio, href: `/studios/${studio.source_id}/`}))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'ja'));
    performer.timeline = [...performer.public_works].sort((a, b) =>
      (b.release_date ?? '').localeCompare(a.release_date ?? '') || a.catalog_code.localeCompare(b.catalog_code, 'en'))
      .map((card) => ({catalog_code: card.catalog_code, release_date: card.release_date, date_source: card.date_source, href: card.href, title: card.title}));
  }
  const orderedPerformersByWork = publicMasters.map((master) => ({
    stable_movie_id: master.stable_movie_id,
    performers: master.source.performer_relations.map(({stable_source_id: id}) => {
      const performer = performerById.get(id);
      if (!performer) throw new Error(`${master.source.catalog_code}: ordered performer ${id} is absent from catalog`);
      const code = master.source.catalog_code;
      const protectedWork = batchThreeProtectedPaths.has('/works/' + code.toLowerCase() + '/');
      // Keep the pre-supplement credits on protected work pages.
      const aliases = protectedWork && performer.profile_alternate_names
        ? performer.profile_alternate_names : performer.schema_alternate_names;
      const legacyName = legacyPageNames.get(id);
      const name = protectedWork ? legacyName : approvedChinese(id) ?? performer.primary_display_name;
      const previousAliases = legacyAliasNames.get(id) ?? [];
      // Promoting an alias to the main name must not drop the work's Person and URL.
      const workAliases = legacyName !== name && (aliases.length || previousAliases.length)
        ? [...new Set([...aliases, ...previousAliases, approvedNames.get(id)?.name_ja ?? performer.name_ja, legacyName])]
          .filter((alias) => alias && alias.normalize('NFKC') !== name.normalize('NFKC'))
        : aliases;
      return {
        stable_performer_id: performer.stable_performer_id,
        primary_display_name: name,
        href: performer.href,
        ...(legacyPageNames.get(id) && legacyPageNames.get(id) !== (approvedChinese(id) ?? performer.primary_display_name)
          ? {legacy_display_name: legacyPageNames.get(id)} : {}),
        // Preserve the existing credit reconciliation driven by the original trial data.
        ...(legacyCreditAliasIds.has(id) ? {
          pilot_alias_names: performer.searchable_aliases.filter(({alias_seo_trial}) => alias_seo_trial).map(({name}) => name),
        } : {}),
        public_alias_names: allowsWorkSeoNames(code) ? workAliases : [],
      };
    }),
  }));

  return {
    public_work_count: cards.length,
    typed_work_count: typedWorkIds.length,
    raw_only_work_count: rawOnlyWorkIds.length,
    no_performer_data_work_count: noPerformerDataWorkIds.length,
    typed_work_ids: typedWorkIds,
    raw_only_work_ids: rawOnlyWorkIds,
    no_performer_data_work_ids: noPerformerDataWorkIds,
    performers: performersWithMetadata,
    ordered_performers_by_work: orderedPerformersByWork,
  };
}

export async function loadPerformerCatalog({
  preservePerformerNames = false,
  loadCardCatalog = preservePerformerNames ? loadLegacyMovieCardCatalog : loadPublishedMovieCardCatalog,
  loadIndex = () => readJson('data/movie-master/index.json'),
  loadLocalization = () => readJson('data/localization/performers-zh-tw.json'),
  loadSearchIndex = () => readJson('data/search-index-v1.json'),
  loadProfiles = () => readJson('data/localization/performer-profiles.json'),
  loadEncyclopedias = loadPerformerEncyclopedias,
  loadMaster = readJson,
} = {}) {
  const [cardCatalog, index, localization, searchIndex, profiles, encyclopedias] = await Promise.all([
    loadCardCatalog(),
    loadIndex(),
    loadLocalization(),
    loadSearchIndex(),
    loadProfiles(),
    loadEncyclopedias(),
  ]);
  const cards = cardCatalog.cards;
  const allEntries = index.entries ?? [];
  validateCanonicalMovieMasterIndexEntries(allEntries);
  const bindings = cards.map((card) => {
    const matches = allEntries.filter(({stable_movie_id: id}) => id === card.stable_movie_id);
    if (matches.length !== 1) throw new Error(`Public card ${card.catalog_code} requires exactly one index entry`);
    const entry = matches[0];
    validatePublicPerformerIndexEntry(card, entry);
    return {card, entry};
  });
  const masters = await Promise.all(bindings.map(async ({card, entry}) => {
    const master = await loadMaster(entry.master_path);
    validatePublicPerformerIndexEntry(card, entry, master);
    return master;
  }));
  return buildPerformerCatalog({cards, masters, localization, searchIndex, profiles, encyclopedias, preservePerformerNames});
}
