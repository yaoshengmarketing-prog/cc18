import {catalogStudioLabel, matchesCatalogStudio} from './catalog-studios.mjs';

const HYPHENS = /[‐‑‒–—―−﹘﹣－]/gu;

export const normalizeSearchText = (value) => String(value ?? '')
  .normalize('NFKC')
  .trim()
  .replace(HYPHENS, '-')
  .replace(/\s+/gu, ' ')
  .toLocaleLowerCase('zh-Hant');

export const compactSearchText = (value) => normalizeSearchText(value).replace(/\s+/gu, '');
export const normalizeCatalogCode = (value) => compactSearchText(value).replace(/-/gu, '');
export const visibleQueryLength = (value) => [...compactSearchText(value).replace(/-/gu, '')].length;

const CATALOG_LINKS = [
  {label: '所有作品', href: '/latest/'},
  {label: '女優目錄', href: '/actresses/'},
  {label: '片商目錄', href: '/studios/'},
  {label: '系列目錄', href: '/series/'},
  {label: '番號目錄', href: '/prefixes/'},
];
const catalogNavigation = (query) => {
  if (/^cc18(?:\.?av)?$/u.test(query)) return [{label: 'CC18 首頁', href: '/'}];
  if (/^(?:封面還原度(?:總覽)?|封面詐欺|還原度)$/u.test(query)) {
    return [{label: '封面還原度總覽', href: '/cover-check/'}];
  }
  if (/^(?:av|jav)(?:目錄(?:大全)?)?$/u.test(query)) return CATALOG_LINKS;
  if (/^(?:av|jav)?(?:最新|新)作品$/u.test(query)) return [{label: '最新作品', href: '/latest/'}];
  return CATALOG_LINKS.filter(({label}) => label === query);
};

export const stripSearchSuffix = (query) => normalizeSearchText(query)
  .replace(/^([a-z]+[ -]?\d+)\s*(?:女優|演員|jav|av)$/u, '$1')
  .replace(/([\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}])\s*(?:a片|jav|av)$/u, '$1');

const SINGLE_CHARACTER_PERFORMER_QUERY = /^(?:\p{Script=Han}|\p{Script=Hiragana}|\p{Script=Katakana})$/u;

export const classifySearchQuery = (value) => {
  const query = String(value ?? '').trim();
  if (!query) return {query, valid: false, reason: 'empty', performerOnly: false};
  const visibleLength = visibleQueryLength(query);
  if (visibleLength >= 2) return {query, valid: true, reason: null, performerOnly: false};
  if (visibleLength === 1 && SINGLE_CHARACTER_PERFORMER_QUERY.test(compactSearchText(query))) {
    return {query, valid: true, reason: null, performerOnly: true};
  }
  return {query, valid: false, reason: 'too_short', performerOnly: false};
};

export const searchableAliasNames = (aliases = []) => aliases
  .filter(({searchable}) => searchable === true)
  .map(({name}) => typeof name === 'string' ? name.trim() : '')
  .filter(Boolean);

const nameWithoutParentheses = (value) => compactSearchText(value).replace(/[()]/gu, '');

const matchName = (person, query) => {
  const details = person.profile_names ?? person.names;
  const detailedChinese = details?.display_name_zh_tw?.value ?? person.display_name;
  const detailedJapanese = details?.name_ja?.value;
  const names = [
    ['display_name_zh_tw', person.display_name_zh_tw, 4],
    ...(detailedChinese && detailedJapanese
      ? [['combined_name', detailedChinese + detailedJapanese, 4],
        ['combined_name', detailedJapanese + detailedChinese, 4]] : []),
    ['name_ja', person.name_ja, 3],
    ['source_name', person.source_name, 2],
    ...(person.searchable_aliases ?? []).map((name) => ['searchable_alias', name, 1]),
    ...(person.partial_search_names ?? []).map((name) => ['sourced_search_name', name, 1]),
    ...(person.exact_search_names ?? person.sourced_search_names ?? [])
      .map((name) => ['exact_search_name', name, 1]),
  ].filter(([, name]) => Boolean(name));
  const normalizedQuery = compactSearchText(query);
  const queryWithoutParentheses = nameWithoutParentheses(query);
  if (!queryWithoutParentheses || person.excluded_search_names?.some((name) => nameWithoutParentheses(name) === queryWithoutParentheses)) return null;
  let best = null;
  for (const [field, name, fieldPriority] of names) {
    const normalizedName = compactSearchText(name);
    const allowsPartial = field !== 'exact_search_name' && field !== 'combined_name'
      && (field !== 'sourced_search_name' || [...normalizedQuery].length > 1);
    const kind = normalizedName === normalizedQuery || normalizedName.replace(/[()]/gu, '') === queryWithoutParentheses ? 'exact'
      : allowsPartial && normalizedName.startsWith(normalizedQuery) ? 'prefix'
        : allowsPartial && normalizedName.includes(normalizedQuery) ? 'partial'
          : null;
    if (!kind) continue;
    const matchPriority = {exact: 3, prefix: 2, partial: 1}[kind];
    const exactBonus = normalizedQuery.length > 1 && kind === 'exact' ? 5000 : 0;
    const score = exactBonus + fieldPriority * 1000 + matchPriority * 100;
    if (!best || score > best.score) best = {name, field, kind, score};
  }
  return best;
};

const titleMatch = (movie, query) => {
  const normalizedQuery = compactSearchText(query);
  const fields = [
    ['display_short_title', movie.search.display_short_title],
    ['article_title', movie.search.article_title],
    ['source_title', movie.search.source_title],
  ];
  for (const [field, value] of fields) {
    if (value && compactSearchText(value).includes(normalizedQuery)) return {field, value};
  }
  return null;
};

export function searchCatalog(index, rawQuery) {
  const classification = classifySearchQuery(rawQuery);
  const {query, performerOnly} = classification;
  if (!classification.valid) return {...classification, links: [], people: [], movies: []};
  const links = catalogNavigation(compactSearchText(query));
  if (links.length) return {...classification, links, people: [], movies: []};
  const matchQuery = stripSearchSuffix(query);

  const people = [];
  const personMatches = new Map();
  for (const person of index.performers ?? []) {
    const match = matchName(person, matchQuery);
    if (!match) continue;
    const result = {...person, match_name: match.name, match_field: match.field, match_kind: match.kind, score: match.score};
    personMatches.set(person.stable_actor_id, result);
    people.push(result);
  }
  people.sort((left, right) => right.score - left.score || left.display_name.localeCompare(right.display_name, 'zh-Hant'));

  const normalizedCodeQuery = normalizeCatalogCode(matchQuery);
  const normalizedQuery = compactSearchText(matchQuery);
  const movies = [];
  const seenMovieIds = new Set();
  for (const movie of index.movies ?? []) {
    let score = 0;
    let reason = '';
    const formalCodeMatches = normalizeCatalogCode(movie.card.catalog_code) === normalizedCodeQuery;
    const alternateCode = movie.search.catalog_codes?.find((code) => normalizeCatalogCode(code) === normalizedCodeQuery);
    if (!performerOnly && (formalCodeMatches || alternateCode)) {
      score = formalCodeMatches ? 20000 : 19000;
      reason = formalCodeMatches ? `番號：${movie.card.catalog_code}` : `商品識別碼：${alternateCode}`;
    } else {
      const matchedPerson = movie.performer_ids.map((id) => personMatches.get(id)).filter(Boolean)
        .sort((left, right) => right.score - left.score)[0];
      if (matchedPerson) {
        score = matchedPerson.score;
        reason = `演員：${matchedPerson.match_name}`;
      } else if (!performerOnly) {
        const matchedTitle = titleMatch(movie, matchQuery);
        const matchedTopic = movie.card.canonical_topics.find(({label}) => compactSearchText(label).includes(normalizedQuery));
        const matchedSourceTag = (movie.search.source_tags ?? []).find((label) => compactSearchText(label).includes(normalizedQuery));
        const matchedStudio = movie.search.studios?.find((name) => matchesCatalogStudio(name, matchQuery));
        if (matchedTitle) {
          score = 500;
          reason = `片名：${matchedTitle.value}`;
        } else if (matchedTopic) {
          score = 400;
          reason = `題材：${matchedTopic.label}`;
        } else if (matchedSourceTag) {
          score = 400;
          reason = `來源標籤：${matchedSourceTag}`;
        } else if (matchedStudio) {
          score = 350;
          reason = `片商：${catalogStudioLabel(matchedStudio)}`;
        } else if (compactSearchText(movie.search.slug).includes(normalizedQuery)) {
          score = 300;
          reason = `作品網址：${movie.search.slug}`;
        }
      }
    }
    if (!score || seenMovieIds.has(movie.card.stable_movie_id)) continue;
    seenMovieIds.add(movie.card.stable_movie_id);
    movies.push({...movie, score, match_reason: reason});
  }
  movies.sort((left, right) => right.score - left.score
    || (right.card.release_date ?? '').localeCompare(left.card.release_date ?? '')
    || left.card.catalog_code.localeCompare(right.card.catalog_code, 'en'));

  return {query, valid: true, reason: null, performerOnly, links, people, movies};
}

export function catalogMissSuggestions(index, value) {
  const match = /^([a-z]+)[ -]?(\d+)$/u.exec(stripSearchSuffix(value));
  if (!match) return null;
  const [, prefix, digits] = match;
  const normalized = prefix + digits;
  const samePrefix = [];
  const similarCodes = [];
  for (const {card, search} of index.movies ?? []) {
    if ([card.catalog_code, ...(search.catalog_codes ?? [])].some((code) =>
      normalizeCatalogCode(code) === normalized)) return {code: card.catalog_code, known: true, samePrefix: [], similarCodes: []};
    const [candidatePrefix, candidateDigits] = card.catalog_code.toLowerCase().split('-');
    if (candidatePrefix === prefix) samePrefix.push(card);
    else if (candidateDigits === digits && candidatePrefix.length === prefix.length
      && [...prefix].filter((letter, position) => candidatePrefix[position] !== letter).length === 1) similarCodes.push(card);
  }
  samePrefix.sort((left, right) => Math.abs(Number(left.catalog_code.split('-')[1]) - Number(digits))
    - Math.abs(Number(right.catalog_code.split('-')[1]) - Number(digits)));
  return {code: `${prefix.toUpperCase()}-${digits}`, known: false, samePrefix: samePrefix.slice(0, 5), similarCodes: similarCodes.slice(0, 5)};
}
