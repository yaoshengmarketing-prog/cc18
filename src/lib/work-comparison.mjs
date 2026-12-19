import {normalizeCatalogCode, normalizeSearchText} from './catalog-search.mjs';

export function compareCatalogWorks(catalog, first, second) {
  const identify = (input) => {
    const normalized = normalizeSearchText(input);
    if (!/^[a-z0-9]*[a-z][a-z0-9]*(?:[- ][a-z0-9]+)*[ -]?\d+$/u.test(normalized)) return null;
    const key = normalizeCatalogCode(input);
    const matches = catalog.filter(({code, codes}) =>
      [code, ...codes.map((entry) => entry.code)].some((value) => normalizeCatalogCode(value) === key));
    return matches.length === 1 ? matches[0] : null;
  };
  const left = identify(first);
  const right = identify(second);
  const result = (verdict, explanation) => ({verdict, explanation, left, right});
  const insufficient = '資料不足無法判斷';
  if (!left || !right) return result(insufficient, '至少一個識別碼在本站資料中沒有唯一對應。請核對正式番號或官方商品識別碼。');
  if (left.code === right.code) {
    if (normalizeCatalogCode(first) === normalizeCatalogCode(second)) {
      return result(insufficient, '兩個輸入是同一識別碼的寫法。請再輸入另一個官方商品識別碼比對版本。');
    }
    return result('已確認同一作品不同版本', '這兩個識別碼在可核對的官方商品資料中對應同一筆作品。');
  }
  if (left.related.some(({code}) => code === right.code) || right.related.some(({code}) => code === left.code)) {
    return result('存在合集與原始作品關係', '收錄對照列出了本次查詢的兩個番號。');
  }
  if (left.standalone && right.standalone && left.primarySource && right.primarySource
    && left.primarySource !== right.primarySource && left.maker && left.maker === right.maker
    && left.title && right.title && left.title !== right.title
    && left.performerIds.length && right.performerIds.length
    && !left.performerIds.some((id) => right.performerIds.includes(id))) {
    return result('已確認不同作品', '同一片商的官方資料分別登載兩部單體作品，原題和本站可核對的演出名單各異。');
  }
  return result(insufficient, '目前沒有可核對的版本、不同作品或合集收錄證據。');
}
