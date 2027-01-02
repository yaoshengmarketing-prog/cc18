import {buildApprovedPerformerTitleNames} from '../src/lib/performer-title-name.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildPerformerLocalizationMap, publicPerformerAliases, resolvePerformerDisplayRecord, validatePerformerLocalizationRecord} from '../src/lib/performer-localization-policy.mjs';
import {loadPerformerCatalog} from '../src/lib/performer-catalog.mjs';
import {batchThreeProtectedPaths} from '../src/lib/batch-three-protection.mjs';
import {allowsWorkSeoNames} from '../src/lib/work-display-titles.mjs';

const readJson = async (path) => JSON.parse(await readFile(new URL(`../${path}`, import.meta.url), 'utf8'));
const approvedDisplays = new Map([
  ['cc18.tv:actor:30343', '相澤澪'],
  ['cc18.tv:actor:25064', '鷲尾芽衣'],
  ['cc18.tv:actor:28722', '淺野心'],
  ['cc18.tv:actor:25389', '七森莉莉'],
  ['cc18.tv:actor:44414', '花宮京子'],
]);
const pilotAliases = new Map([
  ['cc18.tv:actor:46711', ['美咲園香', ['美咲そのか', '美咲園花']]],
  ['cc18.tv:actor:44598', ['櫻由乃', ['桜ゆの', '櫻夕乃']]],
  ['cc18.tv:actor:30283', ['虹村由美', ['虹村ゆみ', '虹村優美']]],
  ['cc18.tv:actor:30287', ['木下日葵', ['木下ひまり', '花沢ひまり', '花澤日葵']]],
  ['cc18.tv:actor:28382', ['小日向美優', ['小日向みゆう', '清原みゆう', '清原美優']]],
]);
const sourceTitleAliases = new Map([
  ['一之瀨蘭', {actorId: 'cc18.tv:actor:27185', sourceRef: 'data/source-records/DSOD-006.json'}],
  ['柚木蓮花', {actorId: 'cc18.tv:actor:29885', sourceRef: 'data/source-records/DSOD-006.json'}],
  ['柊紅葉', {actorId: 'cc18.tv:actor:54025', sourceRef: 'data/source-records/DSOD-006.json'}],
  ['星空音琉', {actorId: 'cc18.tv:actor:54454', sourceRef: 'data/source-records/SNOS-409.json'}],
]);

const buildExpectedPerformerSearch = (performers) => {
  const termsByActorId = new Map();
  for (const performer of performers) {
    const terms = [
      performer.display_name_zh_tw,
      performer.name_ja,
      performer.source_name,
      ...performer.aliases.filter(({searchable}) => searchable).map(({name}) => name),
    ].filter((term) => typeof term === 'string' && term.length > 0);
    termsByActorId.set(performer.source_actor_id, new Set(terms));
  }
  return (query) => {
    const needle = query.trim();
    if (!needle) return [];
    return [...termsByActorId]
      .filter(([, terms]) => [...terms].some((term) => term.includes(needle)))
      .map(([actorId]) => actorId);
  };
};

test('all validated public alias types require searchable names distinct from the primary display', () => {
  const input = {
    source_actor_id: 'cc18.tv:actor:1', source_name: '來源署名',
    name_ja: '主名', display_name_zh_tw: 'ＡＢＣ', verification_status: 'VERIFIED_TW_MARKET',
    source_references: [{}],
  };
  const alias = (name, type, verification_status, searchable = true) => ({
    name, type, verification_status, searchable, source_references: ['fixture'],
  });
  const aliases = [
    alias('主名', 'OFFICIAL_JA_NAME', 'VERIFIED_ORTHOGRAPHIC'),
    alias('曾用名', 'VERIFIED_FORMER_STAGE_NAME', 'VERIFIED_TW_MARKET'),
    alias('市場名', 'VERIFIED_TW_MARKET_NAME', 'VERIFIED_TW_MARKET'),
    alias('有據異體', 'ATTESTED_VARIANT', 'SOURCE_ATTESTED'),
    alias('來源片名寫法', 'SOURCE_TITLE_ALIAS', 'SOURCE_ATTESTED'),
    alias('ABC', 'VERIFIED_TW_MARKET_NAME', 'VERIFIED_TW_MARKET'),
    alias('僅供備查', 'OFFICIAL_JA_NAME', 'VERIFIED_ORTHOGRAPHIC', false),
  ];
  const result = validatePerformerLocalizationRecord({...input, aliases});
  assert.deepEqual(result.aliases.map(({schema_eligible}) => schema_eligible), [true, true, true, true, true, false, false]);
  assert.deepEqual(result.schema_alternate_names, ['主名', '曾用名', '市場名', '有據異體', '來源片名寫法']);
  // Source-title spellings qualify as common variants when the original source is recorded.
  assert.throws(() => validatePerformerLocalizationRecord({...input, aliases: [{...aliases[4], source_references: []}]}),
    /attested, searchable, non-primary provenance/u);
  assert.deepEqual(publicPerformerAliases(input.display_name_zh_tw, result.aliases,
    {name_ja: '主名', name_romaji: 'Stage Name', name_source: {url: 'https://example.test/'}})
    .map(({name}) => name), [...result.schema_alternate_names, 'Stage Name']);
  assert.deepEqual(publicPerformerAliases('ＡＢＣ', [], {name_ja: '未附來源', name_romaji: 'ABC'}), []);
});

test('published performer relations accept optional localization without weakening stable IDs', async () => {
  const [localization, index, ...pendingCredits] = await Promise.all([
    readJson('data/localization/performers-zh-tw.json'),
    readJson('data/movie-master/index.json'),
    readJson('tests/fixtures/source-preflight/ofje-667-performer.json'),
    readJson('tests/fixtures/source-preflight/mida-913-performer.json'),
  ]);
  const publishedMasters = await Promise.all(index.entries
    .filter(({is_published: isPublished, is_demo: isDemo}) => isPublished && !isDemo)
    .map(({master_path: path}) => readJson(path)));
  const namesById = new Map();
  for (const master of publishedMasters) {
    for (const {stable_source_id: id, source_name: name} of master.source.performer_relations) {
      const names = namesById.get(id) ?? new Set();
      names.add(name);
      namesById.set(id, names);
    }
  }
  const expectedIds = [...namesById.keys()].sort();
  const ids = localization.performers.map(({source_actor_id: id}) => id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(ids.filter((id) => !expectedIds.includes(id)), []);
  for (const record of localization.performers) {
    const names = namesById.get(record.source_actor_id);
    assert.ok(names.has(record.source_name), record.source_actor_id);
    const attestedNames = new Set(names);
    for (const credit of pendingCredits) {
      if (record.source_actor_id === credit.stable_source_id) attestedNames.add(credit.source_name);
    }
    assert.deepEqual(new Set([record.source_name, ...(record.source_name_variants ?? [])]), attestedNames);
  }
  for (const id of expectedIds) assert.match(id, /^cc18\.tv:actor:[1-9][0-9]*$/);
  assert.notEqual('cc18.tv:actor:3', 'cc18.tv:tag:3');
});

test('localized display names preserve legacy approvals and require evidence for new approvals', async () => {
  const [localization, evidence] = await Promise.all([
    readJson('data/localization/performers-zh-tw.json'),
    readJson('data/localization/performer-name-evidence.json'),
  ]);
  const legacy = new Map([...approvedDisplays, ...[...pilotAliases].map(([id, [name]]) => [id, name])]);
  const localized = buildPerformerLocalizationMap(localization);
  const approvedNames = buildApprovedPerformerTitleNames(localization);
  for (const [id, name] of legacy) assert.equal(localized.get(id)?.display_name_zh_tw, name, id);
  for (const [id, record] of localized) {
    if (!legacy.has(id) && record.display_name_zh_tw !== null) {
      assert.equal(record.display_name_zh_tw, approvedNames.get(id)?.display_name_zh_tw, id);
    }
  }
  for (const [id, approved] of approvedNames) {
    for (const key of ['display_name_zh_tw', 'name_ja']) {
      const proof = evidence[id]?.approved_profile_names?.[key] ?? evidence[id]?.[key];
      assert.ok(proof, id + ' missing ' + key + ' evidence');
      assert.equal(proof.value, approved[key], id + ' ' + key);
      assert.equal(new URL(proof.source).protocol, 'https:', id);
      assert.match(proof.checked_at, /^\d{4}-\d{2}-\d{2}$/u, id);
      assert.equal(proof.scope, 'profile_and_search', id);
    }
  }
});

test('work aliases retain original credits on protected pages and follow the full catalog elsewhere', async () => {
  const [catalog, legacyCatalog, localization] = await Promise.all([
    loadPerformerCatalog(),
    loadPerformerCatalog({preservePerformerNames: true}),
    readJson('data/localization/performers-zh-tw.json'),
  ]);
  const localizations = buildPerformerLocalizationMap(localization);
  const approvedNames = buildApprovedPerformerTitleNames(localization);
  for (const [id, [name, aliases]] of pilotAliases) {
    const performer = catalog.performers.find(({stable_performer_id: stableId}) => id === stableId);
    assert.equal(performer.primary_display_name, name);
    assert.ok(aliases.every((name) => performer.schema_alternate_names.includes(name)));
    assert.deepEqual(localizations.get(id).aliases.filter((alias) => alias.schema_eligible).map((alias) => alias.name), aliases);
  }
  const byId = new Map(catalog.performers.map((person) => [person.stable_performer_id, person]));
  const legacyById = new Map(legacyCatalog.performers.map((person) => [person.stable_performer_id, person]));
  for (const {stable_movie_id: workId, performers} of catalog.ordered_performers_by_work) {
    for (const performer of performers) {
      assert.deepEqual(performer.pilot_alias_names, pilotAliases.get(performer.stable_performer_id)?.[1]);
      const person = byId.get(performer.stable_performer_id);
      const legacy = legacyById.get(performer.stable_performer_id);
      const code = workId.slice(5);
      const protectedSupplement = batchThreeProtectedPaths.has('/works/' + code.toLowerCase() + '/')
        && person.encyclopedia?.preserve_profile;
      let aliases = protectedSupplement
        ? publicPerformerAliases(person.primary_display_name, localizations.get(person.stable_performer_id)?.aliases ?? [], person.profile)
          .map(({name}) => name)
        : person.schema_alternate_names;
      if (legacy.primary_display_name !== performer.primary_display_name
        && (aliases.length || legacy.schema_alternate_names.length)) {
        const japaneseName = approvedNames.get(performer.stable_performer_id)?.name_ja ?? person.name_ja;
        aliases = [...new Set([...aliases, ...legacy.schema_alternate_names, japaneseName, legacy.primary_display_name])]
          .filter((alias) => alias && alias.normalize('NFKC') !== performer.primary_display_name.normalize('NFKC'));
      }
      assert.deepEqual(performer.public_alias_names, allowsWorkSeoNames(code) ? aliases : [], code);
    }
  }
  const nameChange = catalog.performers.find(({stable_performer_id: id}) => id === 'cc18.tv:actor:28382').profile.name_change;
  assert.equal(nameChange.date, '2024-10-08');
  assert.equal(nameChange.from, '清原みゆう／清原美優');
  assert.equal(nameChange.to, '小日向みゆう／小日向美優');
  assert.equal(nameChange.sources.length, 2);

  const nonPilot = localizations.get('cc18.tv:actor:13845');
  assert.ok(nonPilot.aliases.some((alias) => alias.name === '新村晶' && alias.searchable));
  assert.ok(nonPilot.schema_alternate_names.includes('新村晶'));
  const resolveSource = (sourceName) => resolvePerformerDisplayRecord({stablePerformerId: nonPilot.source_actor_id, sourceName, localizations});
  assert.equal(resolveSource('新村晶').primary_display_name, '新村晶');
  assert.throws(() => resolveSource('新村あかり'), /differs from the source relation/u);
  assert.throws(() => validatePerformerLocalizationRecord({
    ...nonPilot,
    aliases: [{...nonPilot.aliases.find((alias) => alias.name === '新村晶'), source_references: []}],
  }), /requires a supported type and searchable provenance/u);
});

test('source-attested title aliases are searchable but never formal display names', async () => {
  const localization = await readJson('data/localization/performers-zh-tw.json');
  const matchedAliases = new Map();
  for (const performer of localization.performers) {
    assert.ok(performer.source_name);
    assert.ok(performer.name_ja === null || performer.name_ja);
    assert.ok(Array.isArray(performer.aliases));
    assert.ok(Array.isArray(performer.source_references) && performer.source_references.length > 0);
    assert.ok(!sourceTitleAliases.has(performer.display_name_zh_tw));
    for (const alias of performer.aliases.filter(({type}) => type === 'SOURCE_TITLE_ALIAS')) {
      const expected = sourceTitleAliases.get(alias.name);
      assert.ok(expected);
      assert.equal(performer.source_actor_id, expected.actorId);
      assert.equal(alias.verification_status, 'SOURCE_ATTESTED');
      assert.equal(alias.searchable, true);
      assert.equal(alias.display_as_primary, false);
      assert.deepEqual(alias.source_references, [expected.sourceRef]);
      matchedAliases.set(alias.name, performer.source_actor_id);
    }
  }
  assert.deepEqual(matchedAliases, new Map([...sourceTitleAliases].map(([name, {actorId}]) => [name, actorId])));
});

test('performer search contract supports continuous partial matches and deduplicates by stable actor ID', async () => {
  const localization = await readJson('data/localization/performers-zh-tw.json');
  const search = buildExpectedPerformerSearch(localization.performers);
  const cases = new Map([
    ['星空ねる', 'cc18.tv:actor:54454'],
    ['星空音琉', 'cc18.tv:actor:54454'],
    ['ねる', 'cc18.tv:actor:54454'],
    ['音琉', 'cc18.tv:actor:54454'],
    ['星空', 'cc18.tv:actor:54454'],
    ['一ノ瀬ラム', 'cc18.tv:actor:27185'],
    ['一之瀨蘭', 'cc18.tv:actor:27185'],
    ['ラム', 'cc18.tv:actor:27185'],
    ['瀨蘭', 'cc18.tv:actor:27185'],
    ['柚木れんか', 'cc18.tv:actor:29885'],
    ['柚木蓮花', 'cc18.tv:actor:29885'],
    ['れんか', 'cc18.tv:actor:29885'],
    ['蓮花', 'cc18.tv:actor:29885'],
    ['柊もみじ', 'cc18.tv:actor:54025'],
    ['柊紅葉', 'cc18.tv:actor:54025'],
    ['もみじ', 'cc18.tv:actor:54025'],
    ['紅葉', 'cc18.tv:actor:54025'],
  ]);
  for (const [query, actorId] of cases) assert.deepEqual(search(query), [actorId], query);

  // `星空` simultaneously matches source/name_ja and its searchable alias, but returns one entity.
  assert.equal(search('星空').length, 1);
});

test('published Source Records preserve the current typed performer relation set and original names', async () => {
  const [index, registry] = await Promise.all([
    readJson('data/movie-master/index.json'),
    readJson('data/movie-registry.json'),
  ]);
  const publishedEntries = index.entries.filter(({is_published: isPublished}) => isPublished);
  const publishedCodes = registry.records
    .filter(({review_status: status}) => status === 'published')
    .map(({id}) => id)
    .sort();
  assert.deepEqual(publishedEntries.map(({catalog_code: code}) => code).sort(), publishedCodes);
  const publishedSources = await Promise.all(publishedEntries
    .map(({catalog_code: catalogCode}) => readJson(`data/source-records/${catalogCode}.json`)));
  const expectedRecordsWithPerformers = publishedSources.filter(({actress}) => actress.length > 0).length;
  const expectedRelationCount = publishedSources.reduce((count, {actress}) => count + actress.length, 0);
  let recordsWithPerformers = 0;
  let relationCount = 0;
  for (const source of publishedSources) {
    const relations = source.source_relations?.performers ?? [];
    if (source.actress.length === 0) {
      assert.deepEqual(relations, []);
      continue;
    }
    recordsWithPerformers += 1;
    relationCount += relations.length;
    assert.deepEqual(relations.map(({source_name: sourceName}) => sourceName), source.actress);
    for (const relation of relations) {
      assert.equal(relation.source_type, 'actor');
      assert.equal(relation.stable_source_id, `cc18.tv:actor:${relation.source_id}`);
      assert.equal(relation.observed_at, source.fetched_at);
      const url = new URL(relation.source_url);
      assert.equal(url.searchParams.get('s_type'), 'actor');
      assert.equal(url.searchParams.get('s_tid'), relation.source_id);
    }
  }
  assert.equal(recordsWithPerformers, expectedRecordsWithPerformers);
  assert.equal(relationCount, expectedRelationCount);
});

test('optional performer profiles stay source-attributed and never alter display names', async () => {
  const {buildPerformerProfileMap, buildPerformerLocalizationMap} = await import('../src/lib/performer-localization-policy.mjs');
  const [profiles, localization] = await Promise.all([
    readJson('data/localization/performer-profiles.json'),
    readJson('data/localization/performers-zh-tw.json'),
  ]);
  const map = buildPerformerProfileMap(profiles);
  const profile = map.get('cc18.tv:actor:26610');
  assert.equal(profile.name_ja, '楓ふうあ');
  assert.equal(profile.name_romaji, 'KAEDE FUA');
  assert.equal(profile.debut.year_month, '2021-08');
  assert.equal(profile.debut_work.catalog_code, 'SSIS-102');
  assert.equal(profile.debut_work.release_date, '2021-08-19');
  assert.equal(profile.exclusive_studio.from, null);
  assert.equal(buildPerformerLocalizationMap(localization).has('cc18.tv:actor:26610'), false);
  const src = {label: 'x', url: 'https://example.com'};
  const build = (profile) => buildPerformerProfileMap({profiles: [{source_actor_id: 'cc18.tv:actor:1', ...profile}]});
  assert.equal(build({}).get('cc18.tv:actor:1').debut, null);
  assert.throws(() => build({name_ja: 'テスト'}), /require name_source/u);
  assert.throws(() => build({debut: {year_month: '2021-08', source: {label: 'x', url: 'http://example.com'}}}), /https/u);
  assert.throws(() => build({debut: {year_month: '2021-8', source: src}}), /year_month/u);
  assert.throws(() => build({debut_work: {catalog_code: 'A-1', release_date_type: 'guess', source: src}}), /release_date_type/u);
  assert.throws(() => buildPerformerProfileMap({profiles: [{source_actor_id: 'cc18.tv:actor:1'}, {source_actor_id: 'cc18.tv:actor:1'}]}), /Duplicate/u);
});
