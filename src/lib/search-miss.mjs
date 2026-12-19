import {normalizeSearchText, stripSearchSuffix} from './catalog-search.mjs';

export const PUBLIC_CATALOG_PATTERN = /^[A-Z]{2,10}-\d{2,6}$/u;

export function publicSearchMiss(query, publicPrefixes) {
  const normalized = normalizeSearchText(query);
  if (!normalized || normalized.length > 64) return null;
  const code = /^([a-z]{2,10})[ -]?(\d{2,6})$/u.exec(stripSearchSuffix(normalized));
  if (code && publicPrefixes.has(code[1].toUpperCase())) {
    return {type: 'catalog', key: `${code[1].toUpperCase()}-${code[2]}`};
  }
  return {type: 'other', key: ''};
}
