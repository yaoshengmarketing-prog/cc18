import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {onRequestPost} from '../functions/api/search-miss.js';
import {publicSearchMiss} from '../src/lib/search-miss.mjs';
import {buildSearchIndex} from '../scripts/build-search-index.mjs';
import {isExcluded} from '../src/lib/exclusions.mjs';
import {compareCatalogWorks} from '../src/lib/work-comparison.mjs';
import {catalogStudioOptions} from '../src/lib/catalog-studios.mjs';
import {compilationRelations, loadPublicReleaseData, releaseSeriesSummary} from '../src/lib/public-release-data.mjs';
import {retainOfficialReleaseHistory} from '../src/lib/official-release-history.mjs';
import {additionalPerformerSearchNames, performerNames} from '../src/lib/performer-multilingual.mjs';
import {
  catalogMissSuggestions,
  classifySearchQuery,
  compactSearchText,
  normalizeCatalogCode,
  searchCatalog,
  searchableAliasNames,
} from '../src/lib/catalog-search.mjs';

const expectedPeople = new Map([
  ['cc18.tv:actor:54454', {movie: 'cc18:SNOS-409', queries: ['星空ねる', '星空音琉', '星空音琉（星空ねる）', '星空ねる（星空音琉）', 'ねる', '音琉', '星空']}],
  ['cc18.tv:actor:27185', {movie: 'cc18:DSOD-006', queries: ['一ノ瀬ラム', '一之瀨蘭', 'ラム', '瀨蘭']}],
  ['cc18.tv:actor:29885', {movie: 'cc18:DSOD-006', queries: ['柚木れんか', '柚木蓮花', 'れんか', '蓮花']}],
  ['cc18.tv:actor:54025', {movie: 'cc18:DSOD-006', queries: ['柊もみじ', '柊紅葉', 'もみじ', '紅葉']}],
  ['cc18.tv:actor:30343', {movie: 'cc18:SDAB-358', queries: ['相沢澪', '相澤澪']}],
  ['cc18.tv:actor:25064', {movie: 'cc18:SNOS-345', queries: ['鷲尾めい', '鷲尾芽衣']}],
  ['cc18.tv:actor:28722', {movie: 'cc18:SNOS-360', queries: ['浅野こころ', '淺野心']}],
  ['cc18.tv:actor:25389', {movie: 'cc18:SNOS-369', queries: ['七ツ森りり', '七森莉莉']}],
]);

test('sourced performer names and aliases project as strings in both romanized name orders', () => {
  const fact = (value) => ({value, source: 'https://example.com/stage-name', kind: 'public', scope: 'profile_and_search'});
  const names = performerNames({
    person: {stable_actor_id: 'cc18.tv:actor:1'}, rows: [], officialCast: new Map(), exactAliases: [],
    evidence: {
      display_name_zh_tw: fact('小川花'),
      name_ja: fact('小川はな'),
      name_romaji: fact('Ogawa Hana'),
      aliases: [fact('Ogawa Hanna'), fact('花川ハナ'), fact({nested: '無效'}), fact('[object Object]')],
    },
  });
  assert.deepEqual(names.aliases.map(({value}) => value), ['Ogawa Hanna', '花川ハナ']);
  assert.deepEqual(additionalPerformerSearchNames(names), [
    '小川花', '小川はな', 'Ogawa Hana', 'Hana Ogawa', 'Ogawa Hanna', 'Hanna Ogawa', '花川ハナ',
  ]);
});

test('search index follows Movie Master publication boundaries and excludes every draft and demo', async () => {
  const [index, movieMasterIndex] = await Promise.all([
    buildSearchIndex(),
    readFile(new URL('../data/movie-master/index.json', import.meta.url), 'utf8').then(JSON.parse),
  ]);
  const publicCount = movieMasterIndex.entries.filter((entry) => entry.is_published && !entry.is_demo && !isExcluded(entry.catalog_code)).length;
  assert.equal(index.counts.movies, publicCount);
  assert.equal(index.counts.excluded_formal_drafts, movieMasterIndex.formal_draft_count);
  assert.equal(index.counts.excluded_demos, movieMasterIndex.demo_count);
  assert.equal(new Set(index.movies.map(({card}) => card.stable_movie_id)).size, publicCount);
  const includedIds = new Set(index.movies.map(({card}) => card.stable_movie_id));
  for (const entry of movieMasterIndex.entries) {
    assert.equal(includedIds.has(entry.stable_movie_id), entry.is_published === true && entry.is_demo !== true && !isExcluded(entry.catalog_code), entry.catalog_code);
  }
});

test('a CC18 source tag finds its published work even without a canonical mapping', async () => {
  const index = await buildSearchIndex();
  const result = searchCatalog(index, '女同性戀');
  const bban = result.movies.find(({card}) => card.catalog_code === 'BBAN-614');
  assert.ok(bban);
  assert.equal(bban.match_reason, '來源標籤：女同性戀');
  assert.ok(bban.search.source_tags.includes('女同性戀'));
});

test('approved performer names and partials find the intended actor once and find related work', async () => {
  const index = await buildSearchIndex();
  for (const [actorId, {movie, queries}] of expectedPeople) {
    for (const query of queries) {
      const result = searchCatalog(index, query);
      assert.equal(result.people.filter(({stable_actor_id: id}) => id === actorId).length, 1, query);
      assert.equal(new Set(result.people.map(({stable_actor_id: id}) => id)).size, result.people.length, query);
      assert.ok(result.movies.some(({card}) => card.stable_movie_id === movie), query);
      assert.equal(new Set(result.movies.map(({card}) => card.stable_movie_id)).size, result.movies.length, query);
    }
  }
});

test('sourced partial names are searchable and identity evidence alone cannot index a spelling', async () => {
  const index = await buildSearchIndex();
  for (const [query, id] of [['白峰ミ', 25900], ['逢沢み', 29025], ['Miyu', 29025]]) {
    assert.ok(searchCatalog(index, query).people.some(({stable_actor_id}) => stable_actor_id === `cc18.tv:actor:${id}`), query);
  }
  const actorId = 'cc18.tv:actor:29300';
  const actor = index.performers.find(({stable_actor_id}) => stable_actor_id === actorId);
  assert.ok(actor);
  for (const names of [actor.exact_search_names, actor.sourced_search_names, actor.partial_search_names]) {
    assert.ok(!names?.includes('渚愛果'));
  }
  assert.ok(searchCatalog(index, '渚愛果').people.every(({stable_actor_id}) => stable_actor_id !== actorId));
  assert.ok(searchCatalog(index, '渚あいか').people.some(({stable_actor_id}) => stable_actor_id === actorId));
  const miss = catalogMissSuggestions(index, 'DANDYA-045 女優');
  const published = new Set(index.movies.map(({card}) => card.catalog_code));
  assert.equal(miss.known, false);
  assert.ok([...miss.samePrefix, ...miss.similarCodes].every(({catalog_code}) => published.has(catalog_code)));
  assert.equal(catalogMissSuggestions(index, 'DVMM00457').code, 'DVMM-457');
});

test('official edition arrays provide DVD dates and count versions even when a date is absent', async () => {
  const catalog = await loadPublicReleaseData();
  for (const [code, dvdDate] of [
    ['MMPB-144', '2026-11-03'], ['DAM-067', undefined],
    ['MVG-171', '2026-08-25'], ['CJOD-547', '2026-11-24'],
  ]) {
    const work = catalog.get(code);
    assert.ok(work, code);
    assert.equal(work.dvdDate, dvdDate, code);
    assert.equal(work.editions, 2, code);
  }
});

test('official identifiers and directed compilation evidence determine comparison verdicts', () => {
  const original = {code: 'EX-101', title: '原題一', maker: '片商', performerIds: ['p1'], standalone: true,
    codes: [{code: 'ex00101'}], primarySource: 'https://example.com/101',
    includedIn: [{value: ['EX-150'], source_url: 'https://example.com/included-list'}]};
  const compilation = {code: 'EX-150', codes: [], compilation: true, includedIn: [], performers: []};
  const separate = {...original, code: 'EX-102', title: '原題二', codes: [], performerIds: ['p2'],
    primarySource: 'https://example.com/102', includedIn: []};
  const uncertain = {...separate, code: 'EX-103', performerIds: ['p1']};
  const works = [original, compilation, separate, uncertain];
  const evidence = compilationRelations(works);
  assert.deepEqual(evidence.get('EX-101').map(({code}) => code), ['EX-150']);
  assert.deepEqual(evidence.get('EX-150').map(({code}) => code), ['EX-101']);
  assert.equal(evidence.has('EX-102'), false);
  const catalog = works.map((work) => ({...work, related: evidence.get(work.code) ?? []}));
  assert.equal(compareCatalogWorks(catalog, 'ex 101', 'EX00101').verdict, '已確認同一作品不同版本');
  assert.equal(compareCatalogWorks(catalog, 'ex101', 'EX-101').verdict, '資料不足無法判斷');
  assert.equal(compareCatalogWorks(catalog, 'EX-101', 'EX-150').verdict, '存在合集與原始作品關係');
  assert.equal(compareCatalogWorks(catalog, 'EX-101', 'EX-102').verdict, '已確認不同作品');
  assert.equal(compareCatalogWorks(catalog, 'EX-101', 'EX-103').verdict, '資料不足無法判斷');
  assert.equal(compareCatalogWorks(catalog, 'EX-101', 'EX-999').verdict, '資料不足無法判斷');
});

test('official history logs evidence changes but not refreshes, outages or changes of source', () => {
  const source = {url: 'https://example.com/title'};
  const original = {id: 'EX-101', checked_at: '2026-11-01', fetch_status: 'read',
    title_ja: '原題 １', sources: [source], performers_ja: ['演員一'], runtimes: [],
    dates: [{type: 'official_release', label: '發售日', value: '2027-01-05', source: 0}]};
  const unchanged = {...original, title_ja: '原題 1', checked_at: '2026-11-02'};
  assert.equal(retainOfficialReleaseHistory(original, unchanged).release_history, undefined);
  const revised = {...unchanged, dates: [{...original.dates[0], value: '2027-01-12'}]};
  assert.equal(retainOfficialReleaseHistory(original, revised).release_history[0].label, '發行日期異動');
  assert.equal(retainOfficialReleaseHistory(original, {...revised, fetch_status: 'unreadable'}).release_history, undefined);
  assert.equal(retainOfficialReleaseHistory(original, {...revised, sources: [{url: 'https://example.com/other'}]}).release_history, undefined);
});

test('series history separates already released entries from official future release dates', () => {
  const records = ['2026-09-01', '2026-09-03', '2026-09-03', '2026-09-11', '2027-01-04']
    .map((releaseDate, index) => ({code: `EX-${index}`, releaseDate}));
  const summary = releaseSeriesSummary(records, '2026-12-18');
  assert.equal(summary.first.releaseDate, '2026-09-01');
  assert.equal(summary.latest.releaseDate, '2026-09-11');
  assert.equal(summary.next.releaseDate, '2027-01-04');
  assert.equal(summary.median, 5);
});

test('SNOS-345 search keeps source and localized performer names on one actor and approved short title', async () => {
  const index = await buildSearchIndex();
  for (const query of ['鷲尾芽衣', '鷲尾めい']) {
    const result = searchCatalog(index, query);
    assert.deepEqual(result.people.map(({stable_actor_id: id}) => id), ['cc18.tv:actor:25064']);
    const movies = result.movies.filter(({card}) => card.catalog_code === 'SNOS-345');
    assert.equal(movies.length, 1);
    assert.equal(movies[0].card.title, '鷲尾芽衣的美容院乳頭開發');
  }
});

test('single Han and kana characters search performers only with field-priority ordering and stable ID deduplication', async () => {
  const index = await buildSearchIndex();
  const expectedMatches = (query) => index.performers.map((person) => {
    const fields = [
      ['display_name_zh_tw', person.display_name_zh_tw, 4],
      ['name_ja', person.name_ja, 3],
      ['source_name', person.source_name, 2],
      ...(person.searchable_aliases ?? []).map((name) => ['searchable_alias', name, 1]),
    ].filter(([, name]) => Boolean(name));
    let best = null;
    for (const [field, name, priority] of fields) {
      const normalizedName = compactSearchText(name);
      const normalizedQuery = compactSearchText(query);
      const kind = normalizedName === normalizedQuery ? 'exact'
        : normalizedName.startsWith(normalizedQuery) ? 'prefix'
          : normalizedName.includes(normalizedQuery) ? 'partial'
            : null;
      if (!kind) continue;
      const score = priority * 1000 + {exact: 300, prefix: 200, partial: 100}[kind];
      if (!best || score > best.score) best = {field, score};
    }
    return best ? {...person, ...best} : null;
  }).filter(Boolean)
    .sort((left, right) => right.score - left.score || left.display_name.localeCompare(right.display_name, 'zh-Hant'));

  for (const query of ['音', '星', '空', 'ね', '澪']) {
    const result = searchCatalog(index, query);
    const people = expectedMatches(query);
    const byId = new Map(people.map((person) => [person.stable_actor_id, person]));
    const movies = index.movies.filter((movie) => movie.performer_ids.some((id) => byId.has(id)))
      .map((movie) => ({
        ...movie,
        score: Math.max(...movie.performer_ids.map((id) => byId.get(id)?.score ?? 0)),
      }))
      .sort((left, right) => right.score - left.score
        || (right.card.release_date ?? '').localeCompare(left.card.release_date ?? '')
        || left.card.catalog_code.localeCompare(right.card.catalog_code, 'en'));
    assert.equal(result.valid, true, query);
    assert.equal(result.performerOnly, true, query);
    assert.deepEqual(result.people.map(({stable_actor_id}) => stable_actor_id), people.map(({stable_actor_id}) => stable_actor_id), query);
    assert.deepEqual(result.movies.map(({card}) => card.stable_movie_id), movies.map(({card}) => card.stable_movie_id), query);
    assert.equal(new Set(result.people.map(({stable_actor_id}) => stable_actor_id)).size, result.people.length, query);
    assert.equal(new Set(result.movies.map(({card}) => card.stable_movie_id)).size, result.movies.length, query);
  }
  const sound = searchCatalog(index, '音');
  const jaMatchIndex = sound.people.findIndex(({stable_actor_id: id}) => id === 'cc18.tv:actor:28932');
  const aliasMatchIndex = sound.people.findIndex(({stable_actor_id: id}) => id === 'cc18.tv:actor:54454');
  assert.equal(sound.people[jaMatchIndex].match_field, 'name_ja');
  assert.equal(sound.people[aliasMatchIndex].match_field, 'searchable_alias');
  assert.ok(jaMatchIndex < aliasMatchIndex, 'name_ja field priority must outrank searchable_alias');
});

test('single-character performer search never scans movie fields', () => {
  const index = {
    performers: [],
    movies: [{
      card: {stable_movie_id: 'cc18:TEST-001', catalog_code: '音', release_date: null, canonical_topics: [{label: '音'}]},
      performer_ids: [],
      search: {display_short_title: '音', article_title: '音', source_title: '音', slug: '音'},
    }],
  };
  const result = searchCatalog(index, '音');
  assert.equal(result.performerOnly, true);
  assert.deepEqual(result.movies, []);
});

test('catalog normalization handles case, width, spaces and common hyphens without duplicate works', async () => {
  const index = await buildSearchIndex();
  for (const query of ['SNOS-409', 'snos-409', 'ＳＮＯＳ－４０９', 'SNOS 409', 'SNOS—409']) {
    assert.equal(normalizeCatalogCode(query), 'snos409');
    const result = searchCatalog(index, query);
    assert.deepEqual(result.movies.map(({card}) => card.stable_movie_id), ['cc18:SNOS-409'], query);
  }
});

test('unsearchable aliases are excluded and blank, short and missing queries have safe states', async () => {
  const index = await buildSearchIndex();
  assert.deepEqual(searchableAliasNames([
    {name: '有來源別名', searchable: true},
    {name: '純推測候選', searchable: false},
  ]), ['有來源別名']);
  assert.equal(searchCatalog(index, ' ').reason, 'empty');
  for (const query of ['S', '4', '-', '.', '🙂']) assert.equal(searchCatalog(index, query).reason, 'too_short', query);
  for (const query of ['音', '星', 'ね', 'ミ']) assert.equal(classifySearchQuery(query).performerOnly, true, query);
  assert.deepEqual(searchCatalog(index, '完全不存在的查詢').movies, []);
  assert.deepEqual(searchCatalog(index, '<script>alert(1)</script>').people, []);
});

test('cover comparison navigation aliases lead to the overview', () => {
  for (const query of ['封面還原度', '封面詐欺', '還原度', '封面還原度總覽', '封面 還原度']) {
    assert.deepEqual(searchCatalog({}, query).links, [{label: '封面還原度總覽', href: '/cover-check/'}]);
  }
});

test('GSC queries return the intended first destination and leave excluded works absent', async () => {
  const index = await buildSearchIndex();
  const fixture = await readFile(new URL('./fixtures/gsc-query-20261218.csv', import.meta.url), 'utf8');
  const rows = fixture.trim().split(/\r?\n/u).slice(1).map((line) => line.split(','));
  let related = 0;
  for (const [query, expected] of rows) {
    const found = searchCatalog(index, query);
    if (query === '角色扮演 a片' || query === '半中半外') {
      assert.deepEqual(found.movies, searchCatalog(index, query.split(' ')[0]).movies, query);
      assert.ok(found.movies.length, query);
      related++;
      continue;
    }
    const first = found.links?.[0]?.href ?? found.people[0]?.stable_actor_id ?? found.movies[0]?.card.catalog_code ?? '';
    assert.equal(first, expected, query);
    if (expected) related++;
  }
  assert.ok(related >= 23);
});

test('sourced names, verified exact spellings and official product identifiers preserve stable identity', async () => {
  const index = await buildSearchIndex();
  for (const [query, id] of [
    ['逢沢みゆ', 29025], ['Miyu Aizawa', 29025], ['逢澤美羽', 29025],
    ['白峰ミウ', 25900], ['天川そら', 24396], ['渚あいか', 29300],
  ]) {
    assert.equal(searchCatalog(index, query).people[0]?.stable_actor_id, `cc18.tv:actor:${id}`, query);
  }
  for (const query of ['DVMM00457', 'DVMM-457 女優']) {
    assert.equal(searchCatalog(index, query).movies[0]?.card.catalog_code, 'DVMM-457', query);
  }
  assert.equal(searchCatalog(index, 'DVMM0000457').movies.length, 0);
});

test('zero-result telemetry increments only anonymous aggregates in the optional store', async () => {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec(await readFile(new URL('../cloudflare/search-misses.sql', import.meta.url), 'utf8'));
    const env = {
      SEARCH_MISS_ENABLED: '1',
      SEARCH_STATS: {
        prepare: (sql) => ({bind: (...params) => ({run: () => db.prepare(sql).run(...params)})}),
      },
      ASSETS: {fetch: (request) => Promise.resolve(new Response(null, {
        status: new URL(request.url).pathname === '/prefixes/dvmm/' ? 200 : 404,
      }))},
    };
    const origin = 'https://jav.com.tw';
    const send = (payload, configuration = env) => onRequestPost({
      env: configuration,
      request: new Request(`${origin}/api/search-miss`, {method: 'POST', headers: {Origin: origin}, body: JSON.stringify(payload)}),
    });
    const prefixes = new Set(['DVMM']);
    const catalog = publicSearchMiss('ＤＶＭＭ 999 女優', prefixes);
    const other = publicSearchMiss('private@example.com', prefixes);
    assert.deepEqual(catalog, {type: 'catalog', key: 'DVMM-999'});
    assert.deepEqual(other, {type: 'other', key: ''});
    assert.equal((await send(catalog, {})).status, 204);
    assert.equal((await send(catalog)).status, 204);
    await send(catalog);
    await send(other);
    await send({type: 'catalog', key: 'EMP-12345'});
    await send({type: 'other', key: 'private@example.com'});
    await send({type: 'catalog', key: 'DVMM-999', ip: '192.0.2.1'});
    assert.deepEqual(db.prepare('SELECT query_key, result_count, miss_count FROM search_misses ORDER BY query_key').all()
      .map(({query_key, result_count, miss_count}) => [query_key, result_count, miss_count]), [
      ['', 0, 1], ['DVMM-999', 0, 2],
    ]);
  } finally {
    db.close();
  }
});

test('build-time search index is deterministic and current on disk', async () => {
  const first = await buildSearchIndex();
  const second = await buildSearchIndex();
  assert.equal(JSON.stringify(first), JSON.stringify(second));
  const onDisk = JSON.parse(await readFile(new URL('../data/search-index-v1.json', import.meta.url), 'utf8'));
  assert.deepEqual(onDisk, first);
});

test('search page uses safe DOM output, preserves query URLs, and header/home entries target formal search', async () => {
  const [page, layout, home] = await Promise.all([
    readFile(new URL('../src/pages/search/index.astro', import.meta.url), 'utf8'),
    readFile(new URL('../src/layouts/BaseLayout.astro', import.meta.url), 'utf8'),
    readFile(new URL('../src/pages/index.astro', import.meta.url), 'utf8'),
  ]);
  assert.match(page, /robots="noindex,follow"/);
  assert.match(page, /action="\/search\/" method="get"/);
  assert.match(page, /new URLSearchParams\(location\.search\)\.get\('q'\)/);
  assert.match(page, /encodeURIComponent\(query\)/);
  assert.match(page, /textContent = value/);
  assert.match(page, /人物姓名可輸入一個中文或日文字/);
  assert.doesNotMatch(page, /innerHTML|insertAdjacentHTML/);
  assert.match(layout, /class="search-link" href="\/search\/"/);
  assert.match(home, /form action="\/search\/" method="get"/);
});

test('sourced multilingual names connect Chinese, Japanese, kana and both romaji orders to the same published works', async () => {
  const index = await buildSearchIndex();
  for (const id of ['cc18.tv:actor:189', 'cc18.tv:actor:22084', 'cc18.tv:actor:29025']) {
    const {names, related_movie_ids: related} = index.performers.find(({stable_actor_id}) => stable_actor_id === id);
    const roman = names.name_romaji.value;
    for (const query of [names.display_name_zh_tw.value, names.name_ja.value, names.name_kana.value, roman, roman.split(/\s+/u).reverse().join(' ')]) {
      const {people, movies} = searchCatalog(index, query);
      assert.ok(people.some(({stable_actor_id}) => stable_actor_id === id), `${id}: ${query} should find the performer`);
      assert.ok(movies.some(({card}) => related.includes(card.stable_movie_id)), `${id}: ${query} should find related works`);
    }
    for (const field of [names.display_name_zh_tw, names.name_ja, names.name_kana, names.name_romaji]) {
      assert.equal(new URL(field.source).protocol, 'https:');
    }
  }
});

test('clue filters combine confirmed catalog facets and leave unknown cast counts unmatched', async () => {
  const {filterCatalogClues} = await import('../src/lib/catalog-clues.mjs');
  const match = {card: {catalog_code:'DEMO-001', title:'窗邊故事', release_date:'2025-02-09', date_source:'official_release',
    canonical_topics:[{id:'story'}]}, performer_ids:['one','two'],
    search:{studios:['片商甲'], series:['系列甲'], source_title:'窓辺の物語'}};
  const unknownCast = {...match, performer_ids:[]};
  const unconfirmedDate = {...match, card:{...match.card, date_source:'source_record'}};
  assert.deepEqual(filterCatalogClues([match, unknownCast, unconfirmedDate], {
    from:'2024', to:'2026', studio:'片商甲', series:'系列甲', title:'窓辺', prefix:'DEMO', cast:'2', topic:'story',
  }), [match]);
  assert.deepEqual(filterCatalogClues([match], {studio:'片商乙', cast:'2'}), []);
  assert.deepEqual(filterCatalogClues([match], {cast:'3+'}), []);
});

test('studio aliases share one finder option and both names find works', async () => {
  const {filterCatalogClues} = await import('../src/lib/catalog-clues.mjs');
  const index = await buildSearchIndex();
  const options = catalogStudioOptions(index.movies);
  assert.ok(options.includes('MOODYZ'));
  assert.ok(!options.includes('ムーディーズ'));
  assert.equal(new Set(options.map(compactSearchText)).size, options.length);
  const expected = index.movies.filter(({search}) => search.studios.some((name) => ['MOODYZ', 'ムーディーズ'].includes(name)));
  assert.ok(expected.some(({search}) => search.studios.includes('MOODYZ')));
  assert.ok(expected.some(({search}) => search.studios.includes('ムーディーズ')));
  for (const name of ['MOODYZ', 'ムーディーズ']) {
    assert.deepEqual(filterCatalogClues(index.movies, {studio: name}), expected);
    const found = new Set(searchCatalog(index, name).movies.map(({card}) => card.stable_movie_id));
    assert.ok(expected.every(({card}) => found.has(card.stable_movie_id)), name);
  }
});

test('performer search accepts a pasted bilingual heading with fullwidth or ASCII parentheses', async () => {
  const index = JSON.parse(await readFile(new URL('../data/search-index-v1.json', import.meta.url), 'utf8'));
  const names = ['西宮夢（西宮ゆめ）', '西宮夢(西宮ゆめ)', ' 西宮夢 ( 西宮ゆめ ) ', '西宮夢', '西宮ゆめ'];
  for (const query of names) {
    assert.ok(searchCatalog(index, query).people.some(({stable_actor_id}) => stable_actor_id === 'cc18.tv:actor:13288'), query);
  }
});
