import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadPublishedMovieCardCatalog} from '../src/lib/movie-master.mjs';
import {isExcluded} from '../src/lib/exclusions.mjs';
import {searchableAliasNames} from '../src/lib/catalog-search.mjs';
import {parsePerformerStableId, performerRouteSegment} from '../src/lib/performer-url.mjs';
import {buildPerformerLocalizationMap, buildPerformerProfileMap, resolvePerformerDisplayRecord} from '../src/lib/performer-localization-policy.mjs';
import {loadPerformerEncyclopedias} from '../src/lib/performer-encyclopedia.mjs';
import {additionalPerformerSearchNames, approvedPerformerNames, mergeApprovedProfileNames, officialPerformerCredits, performerNames} from '../src/lib/performer-multilingual.mjs';
import {loadPublicProfiles} from '../src/lib/performer-public-profile.mjs';
import {buildApprovedPerformerTitleNames} from '../src/lib/performer-title-name.mjs';
import {creditedNameChanges, useApprovedCreditedNames} from '../src/lib/credited-performer-names.mjs';
import {batchThreeProtectedPaths} from '../src/lib/batch-three-protection.mjs';
import {
  validateCanonicalMovieIdentity,
  validateCanonicalMovieMasterIndexEntries,
  validateCanonicalMovieMasterIndexEntry,
  validateMovieMasterAgainstIndexEntry,
} from '../src/lib/movie-master-identity.mjs';

const root = resolve(import.meta.dirname, '..');
const outputPath = resolve(root, 'data/search-index-v1.json');
const readText = (path) => readFile(resolve(root, path), 'utf8');
const readJson = async (path) => JSON.parse(await readText(path));
const readOptionalJson = async (path) => {
  try { return await readJson(path); }
  catch (error) { if (error.code !== 'ENOENT') throw error; return null; }
};
const displayOverrides = JSON.parse(await readFile(resolve(root, 'data/display-overrides.json'), 'utf8')).works ?? {};
const clean = (value) => typeof value === 'string' && value.trim() ? value.trim() : null;
const stableJson = (value) => `${JSON.stringify(value, null, 2)}\n`;

export const buildSearchLocalizationMap = (localization) => {
  return buildPerformerLocalizationMap(localization);
};

export const validateSearchDisplayPerformers = (performers, catalogCode) => {
  const ids = (performers ?? []).map((performer) => {
    parsePerformerStableId(performer.source_actor_id);
    return performer.source_actor_id;
  });
  for (const [index, id] of ids.entries()) {
    if (ids.indexOf(id) !== index) throw new Error(`${catalogCode}: duplicate Search performer ID ${id}`);
  }
  return ids;
};

export const validateCanonicalSearchMovieIdentity = validateCanonicalMovieIdentity;
export const validateCanonicalSearchIndexEntryIdentity = validateCanonicalMovieMasterIndexEntry;

export const validateSearchIndexEntryMaster = ({entry, master}) => {
  const identity = validateMovieMasterAgainstIndexEntry(entry, master);
  if (entry.is_demo !== (master.is_demo === true)
    || entry.is_published !== (master.publishing?.is_published === true)) {
    throw new Error(`${identity.catalogCode}: Movie Master index publication identity mismatch`);
  }
  return identity;
};

export const validateSearchPerformerProjection = (master, catalogCode) => {
  if (!Array.isArray(master.source?.performer_relations)) {
    throw new Error(`${catalogCode}: typed performer relations must be an array`);
  }
  if (!Array.isArray(master.display?.performers)) {
    throw new Error(`${catalogCode}: display performers must be an array`);
  }
  const relationIds = master.source.performer_relations.map((relation) => {
    if (relation?.source_type !== 'actor') throw new Error(`${catalogCode}: non-actor typed performer relation`);
    parsePerformerStableId(relation.stable_source_id);
    return relation.stable_source_id;
  });
  const displayIds = validateSearchDisplayPerformers(master.display.performers, catalogCode);
  if (relationIds.length !== displayIds.length
    || relationIds.some((id, index) => id !== displayIds[index])) {
    throw new Error(`${catalogCode}: typed performer relations and display performers differ in identity, order or multiplicity`);
  }
  return displayIds;
};

export const validateSearchMasterAuthority = ({entry, card, master}) => {
  const {catalogCode} = validateSearchIndexEntryMaster({entry, master});
  validateCanonicalSearchMovieIdentity({
    stableMovieId: card?.stable_movie_id,
    catalogCode: card?.catalog_code,
    label: `${catalogCode} card`,
  });
  if (entry.stable_movie_id !== card.stable_movie_id || entry.catalog_code !== card.catalog_code) {
    throw new Error(`${catalogCode}: Search index entry, card and Movie Master identity mismatch`);
  }
  if (entry.is_published !== true || entry.is_demo === true || master.is_demo === true
    || master.publishing?.is_published !== true || master.publishing?.indexability !== 'INDEX') {
    throw new Error(`${catalogCode}: public card is not backed by an eligible Movie Master`);
  }
  return validateSearchPerformerProjection(master, catalogCode);
};

export const validateSearchAuthorityBijection = ({bindings, cards}) => {
  if (!Array.isArray(bindings) || !Array.isArray(cards)) throw new Error('Search authority bindings and cards must be arrays');
  const cardsById = new Map();
  const cardCodes = new Set();
  for (const card of cards) {
    validateCanonicalSearchMovieIdentity({
      stableMovieId: card?.stable_movie_id,
      catalogCode: card?.catalog_code,
      label: 'Published MovieCard projection',
    });
    if (cardsById.has(card.stable_movie_id) || cardCodes.has(card.catalog_code)) {
      throw new Error(`Duplicate published MovieCard identity: ${card.stable_movie_id} / ${card.catalog_code}`);
    }
    cardsById.set(card.stable_movie_id, card);
    cardCodes.add(card.catalog_code);
  }
  const seenEntryIds = new Set();
  const seenEntryCodes = new Set();
  const seenMasterPaths = new Set();
  const result = [];
  for (const binding of bindings) {
    const {entry, master} = binding;
    const identity = validateSearchIndexEntryMaster({entry, master});
    if (seenEntryIds.has(identity.stableMovieId) || seenEntryCodes.has(identity.catalogCode)
      || seenMasterPaths.has(identity.masterPath)) {
      throw new Error(`Duplicate public Movie Master authority: ${identity.stableMovieId} / ${identity.masterPath}`);
    }
    seenEntryIds.add(identity.stableMovieId);
    seenEntryCodes.add(identity.catalogCode);
    seenMasterPaths.add(identity.masterPath);
    const card = cardsById.get(identity.stableMovieId);
    if (!card) throw new Error(`${identity.catalogCode}: public Movie Master has no matching card`);
    validateSearchMasterAuthority({entry, card, master});
    result.push({...binding, card});
  }
  const consumedIds = new Set(result.map(({entry}) => entry.stable_movie_id));
  const extraCards = [...cardsById.keys()].filter((id) => !consumedIds.has(id));
  if (result.length !== cards.length || extraCards.length > 0) {
    throw new Error(`Public Movie Master/card sets are not bijective; extra cards: ${extraCards.join(', ') || 'none'}`);
  }
  return result;
};

export const validateSearchIndexEntries = (entries) => {
  return validateCanonicalMovieMasterIndexEntries(entries);
};

export async function loadSearchAuthorityBindings(movieIndex, cardCatalog, {loadMaster = readJson} = {}) {
  validateSearchIndexEntries(movieIndex?.entries);
  if (!Array.isArray(cardCatalog?.cards)) throw new Error('Published MovieCard catalog cards must be an array');
  const loaded = [];
  for (const entry of movieIndex.entries) {
    if (isExcluded(entry.catalog_code)) continue;
    const master = await loadMaster(entry.master_path);
    const identity = validateSearchIndexEntryMaster({entry, master});
    if (entry.is_published === true && entry.is_demo !== true
      && master.publishing?.indexability === 'INDEX') {
      validateSearchPerformerProjection(master, identity.catalogCode);
      loaded.push({entry, master});
    }
  }
  return validateSearchAuthorityBijection({bindings: loaded, cards: cardCatalog.cards});
}

export async function buildSearchIndex() {
  const [movieIndexText, localizationText, taxonomyText, profiles, publicProfiles, corrections, encyclopedias, nameEvidence] = await Promise.all([
    readText('data/movie-master/index.json'),
    readText('data/localization/performers-zh-tw.json'),
    readText('data/taxonomy.json'),
    readJson('data/localization/performer-profiles.json'),
    loadPublicProfiles({root}),
    readJson('data/search-performer-spellings.json'),
    loadPerformerEncyclopedias(),
    readJson('data/localization/performer-name-evidence.json'),
  ]);
  const movieIndex = JSON.parse(movieIndexText);
  validateSearchIndexEntries(movieIndex.entries);
  const cardCatalog = await loadPublishedMovieCardCatalog();
  const localization = JSON.parse(localizationText);
  const approvedNames = buildApprovedPerformerTitleNames(localization);
  const taxonomy = JSON.parse(taxonomyText);
  const authorityBindings = await loadSearchAuthorityBindings(movieIndex, cardCatalog);
  const localizedById = buildSearchLocalizationMap(localization);
  const profileById = buildPerformerProfileMap(profiles);
  const sourcedSpellings = corrections.filter(({status, spelling_source}) =>
    status === '已核對' && typeof spelling_source === 'string' && /^https:\/\/[^\s/]+/u.test(spelling_source));
  const correctionsById = Map.groupBy(sourcedSpellings, ({stable_actor_id}) => stable_actor_id);
  const taxonomyLabels = new Map(taxonomy.tags.map(({id, label}) => [id, label]));
  const performerMap = new Map();
  const movies = [];

  const officialFacts = await Promise.all(authorityBindings.map(({entry}) =>
    readOptionalJson(`data/official-facts/${entry.catalog_code}.json`)));
  const encyclopediaById = new Map(encyclopedias.filter((record) => !record.preserve_profile)
    .map((record) => [record.stable_performer_id, record]));
  const namesByActor = new Map([...localizedById].map(([id, localized]) => [
    id, [localized.name_ja, ...(localized.aliases ?? []).filter(({type}) => type === 'OFFICIAL_JA_NAME').map(({name}) => name)],
  ]));
  const officialCast = officialPerformerCredits(authorityBindings, officialFacts, namesByActor);
  for (const [movieIndex, {entry, master, card}] of authorityBindings.entries()) {
    const performerIds = validateSearchMasterAuthority({entry, card, master});
    const displayPerformers = master.display.performers;
    for (const [index, performer] of displayPerformers.entries()) {
      const stableActorId = performerIds[index];
      const sourceRelation = master.source.performer_relations[index];
      const localized = resolvePerformerDisplayRecord({
        stablePerformerId: stableActorId,
        sourceName: sourceRelation.source_name,
        localizations: localizedById,
      });
      const expectedDisplayName = clean(localized.display_name_zh_tw) ?? clean(localized.name_ja) ?? clean(localized.source_name);
      if (!expectedDisplayName || performer.display_name !== expectedDisplayName) {
        throw new Error(`${entry.catalog_code}: performer display projection mismatch for ${stableActorId}`);
      }
      const approved = approvedNames.get(stableActorId);
      const current = performerMap.get(stableActorId) ?? {
        stable_actor_id: stableActorId,
        display_name: clean(approved?.display_name_zh_tw) ?? clean(performer.display_name),
        display_name_zh_tw: clean(approved?.display_name_zh_tw) ?? clean(localized.display_name_zh_tw),
        name_ja: clean(localized.name_ja),
        source_name: clean(localized.source_name),
        searchable_aliases: searchableAliasNames(localized.aliases),
        related_movie_ids: [],
      };
      if (!performerMap.has(stableActorId)) {
        const profile = profileById.get(stableActorId);
        const rows = (publicProfiles.get(performerRouteSegment(stableActorId))?.rows ?? []).map((row) => {
          if (row.key !== 'aliases') return row;
          // Protected profiles still render their original attribution rows.
          const splitNames = (entries) => entries.flatMap((entry) => entry.text.split(/[、；，]/u)
            .map((text) => ({...entry, text: text.replace(/（(?:舊藝名|暱稱)）|^中文又譯/gu, '').trim()}))
            .filter(({text}) => text));
          return {...row, items: splitNames(row.items), variants: splitNames(row.variants)};
        });
        const nameRows = rows.filter(({key}) => ['name_ja', 'name_romaji', 'name_official_zh', 'name_tw_market', 'aliases'].includes(key));
        const existing = new Set([current.display_name, current.name_ja, current.source_name, ...current.searchable_aliases]);
        const sourcedNames = [
          ...(profile?.name_source?.url ? [profile.name_ja, profile.name_romaji] : []),
          ...nameRows.flatMap(({items, variants}) => [...items, ...variants]
            .filter(({source}) => source?.url).map(({text}) => text)),
        ].map(clean).filter((name) => name && !existing.has(name));
        const exactAliases = correctionsById.get(stableActorId) ?? [];
        current.names = performerNames({person: {...current, display_name_zh_tw: clean(localized.display_name_zh_tw)},
          profile, rows, officialCast, exactAliases,
          encyclopedia: encyclopediaById.get(stableActorId), evidence: nameEvidence[stableActorId]});
        const exactNames = exactAliases.map(({name}) => clean(name)).filter(Boolean);
        const legacyNames = [...new Set([...sourcedNames, ...exactNames])];
        if (legacyNames.length) current.sourced_search_names = legacyNames;
        const decision = nameEvidence[stableActorId]?.title_decision;
        if (decision?.primary) current.profile_names = approvedPerformerNames(current.names, decision, stableActorId);
        const approvedProfile = nameEvidence[stableActorId]?.approved_profile_names;
        if (approvedProfile && !decision?.preserve_title) {
          current.profile_names = mergeApprovedProfileNames(current.profile_names ?? current.names, approvedProfile, decision);
        }
        if (approved?.display_name_zh_tw) {
          const names = current.profile_names ?? current.names;
          const normalized = approvedPerformerNames(names, {
            primary: approved.display_name_zh_tw,
            japanese: approved.name_ja ?? names.name_ja?.value,
            excluded_aliases: decision?.excluded_aliases,
          }, stableActorId);
          const prior = names.former_spellings ?? [];
          const represented = new Set([normalized.display_name_zh_tw, normalized.name_ja, normalized.name_kana,
            normalized.name_romaji, ...normalized.aliases, ...normalized.former_spellings].filter(Boolean).map(({value}) => value));
          normalized.former_spellings.push(...prior.filter(({value}) => !represented.has(value)));
          current.profile_names = normalized;
        }
        const additional = [
          ...additionalPerformerSearchNames(current.names),
          ...(current.profile_names ? additionalPerformerSearchNames(current.profile_names) : []),
          ...(decision?.search_only ?? []),
        ].filter((name) => !existing.has(name));
        if (decision?.excluded_search_names) current.excluded_search_names = decision.excluded_search_names;
        if (sourcedNames.length || additional.length) current.partial_search_names = [...new Set([...sourcedNames, ...additional])];
        if (exactNames.length) current.exact_search_names = [...new Set(exactNames)];
      }
      current.related_movie_ids.push(master.stable_movie_id);
      performerMap.set(stableActorId, current);
    }

    const topicIds = (master.derived?.canonical_topic_tag_ids ?? []).filter((id) => taxonomyLabels.has(id));
    const names = batchThreeProtectedPaths.has(card.href) ? [] : creditedNameChanges(master.source.performer_relations);
    const facts = officialFacts[movieIndex];
    const catalogCodes = facts?.id === entry.catalog_code && facts.fetch_status !== 'unreadable'
      ? [...new Set((facts.catalog_codes ?? []).map(({code}) => clean(code)).filter((code) =>
        code && /^[a-z0-9-]+$/iu.test(code) && code.toUpperCase() !== entry.catalog_code))]
      : [];
    movies.push({
      card: {...card, canonical_topics: topicIds.map((id) => ({id, label: taxonomyLabels.get(id)}))},
      performer_ids: performerIds,
      search: {
        ...(catalogCodes.length ? {catalog_codes: catalogCodes} : {}),
        studios: [...new Set([facts?.maker, ...(master.source?.fac_relations ?? []).map(({source_name}) => source_name)].filter(Boolean))],
        series: [...new Set([facts?.series, ...(master.source?.series_relations ?? []).map(({source_name}) => source_name)].filter(Boolean))],
        source_title: clean(displayOverrides[master.catalog_code ?? '']?.source_title ?? displayOverrides[String(master.stable_movie_id ?? '').replace(/^cc18:/, '')]?.source_title ?? master.source?.source_title),
        source_tags: (master.source?.source_tags ?? []).map(clean).filter(Boolean),
        article_title: clean(useApprovedCreditedNames(master.titles?.article_title, names)),
        display_short_title: clean(useApprovedCreditedNames(master.titles?.display_short_title, names)),
        slug: clean(master.slug),
      },
    });
  }

  const publicCount = movieIndex.entries.filter((entry) => entry.is_published && !entry.is_demo && !isExcluded(entry.catalog_code)).length;
  if (movies.length !== publicCount) {
    throw new Error(`Search index expected ${publicCount} published eligible movies, received ${movies.length}`);
  }
  movies.sort((left, right) => (right.card.release_date ?? '').localeCompare(left.card.release_date ?? '')
    || left.card.catalog_code.localeCompare(right.card.catalog_code, 'en'));
  const performers = [...performerMap.values()].map((performer) => ({
    ...performer,
    related_movie_ids: [...new Set(performer.related_movie_ids)],
  })).sort((left, right) => left.display_name.localeCompare(right.display_name, 'zh-Hant')
    || left.stable_actor_id.localeCompare(right.stable_actor_id, 'en'));
  const sourceRevision = createHash('sha256').update(movieIndexText).update(localizationText).update(taxonomyText)
    .update(JSON.stringify(performers)).update(JSON.stringify(movies)).digest('hex');

  return {
    schema_version: '1.0.0',
    source_revision: `sha256:${sourceRevision}`,
    source_generated_at: movieIndex.generated_at,
    counts: {
      movies: movies.length,
      performers: performers.length,
      excluded_formal_drafts: movieIndex.formal_draft_count,
      excluded_demos: movieIndex.demo_count,
    },
    performers,
    movies,
  };
}

async function main() {
  const mode = process.argv[2] ?? '--write';
  const payload = await buildSearchIndex();
  const next = stableJson(payload);
  let current = null;
  try { current = await readFile(outputPath, 'utf8'); } catch {}
  if (mode === '--write') {
    if (current !== next) await writeFile(outputPath, next);
    console.log(`Search index write complete: ${payload.counts.movies} movie(s), ${payload.counts.performers} performer(s), ${current === next ? 0 : 1} file(s) changed.`);
    return;
  }
  if (mode === '--check') {
    if (current !== next) throw new Error('data/search-index-v1.json is stale; run npm run search-index:build');
    console.log(`Search index check passed: ${payload.counts.movies} movie(s), ${payload.counts.performers} performer(s).`);
    return;
  }
  if (mode === '--report') {
    console.log(JSON.stringify(payload.counts, null, 2));
    return;
  }
  throw new Error(`Unknown mode: ${mode}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => { console.error(error.message); process.exit(1); });
}
