import {compactSearchText} from './catalog-search.mjs';
import {matchesCatalogStudio} from './catalog-studios.mjs';

export function filterCatalogClues(movies, filters) {
  const title = compactSearchText(filters.title);
  return movies.filter(({card, performer_ids: cast, search}) => {
    const year = card.date_source === 'official_release' ? card.release_date?.slice(0, 4) : undefined;
    const prefix = card.catalog_code.replace(/-\d+$/u, '');
    const titles = [card.title, search.source_title, search.display_short_title, search.article_title];
    return (!filters.from || (year && year >= filters.from))
      && (!filters.to || (year && year <= filters.to))
      && (!filters.studio || search.studios?.some((name) => matchesCatalogStudio(name, filters.studio)))
      && (!filters.series || search.series?.includes(filters.series))
      && (!filters.prefix || prefix === filters.prefix)
      && (!title || titles.some((value) => compactSearchText(value).includes(title)))
      && (!filters.cast || (cast.length > 0 && (filters.cast === '3+' ? cast.length >= 3 : cast.length === Number(filters.cast))))
      && (!filters.topic || card.canonical_topics.some(({id}) => id === filters.topic));
  });
}
