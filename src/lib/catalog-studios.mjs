const studioKey = (name) => name.normalize('NFKC').replace(/\s+/gu, '').toLowerCase();

// The official release facts and source studio labels use these names for the same works.
const studioAliases = new Map([
  ['AVS collector’s', 'AVS'],
  ['SODクリエイト', 'SOD'],
  ['TAMEIKE', '溜池五郎'],
  ['I.ENERGY', 'アイエナジー'],
  ['IDEA POCKET', 'アイデアポケット'],
  ['AKNR', 'アキノリ'],
  ['ATTACKERS', 'アタッカーズ'],
  ['ALICE JAPAN', 'アリスJAPAN'],
  ['S1 Style', 'エスワン ナンバーワンスタイル'],
  ["M's Video", 'エムズビデオグループ'],
  ['クリスタル映像', '水晶映像'],
  ['gloryquest', 'グローリークエスト'],
  ['TAKARA', 'タカラ映像'],
  ['DEEPS', 'ディープス'],
  ['Natural High', 'ナチュラルハイ'],
  ['Hibino', 'ヒビノ'],
  ['PREMIUM', 'プレミアム'],
  ['MAXING', 'マキシング'],
  ['MAX-A', 'マックスエー'],
  ['マドンナ', '瑪丹娜'],
  ['MOODYZ', 'ムーディーズ'],
  ['WANZ', 'ワンズファクトリー'],
  ['WAAP', 'ワープエンタテインメント'],
].flatMap(([label, alias]) => [[studioKey(label), label], [studioKey(alias), label]]));

export function catalogStudioLabel(name) {
  return studioAliases.get(studioKey(name)) ?? name;
}

export function catalogStudioOptions(movies) {
  const labels = new Map();
  for (const {search} of movies) {
    for (const name of search.studios ?? []) {
      const label = catalogStudioLabel(name);
      const key = studioKey(label);
      const current = labels.get(key);
      if (!current || label < current) labels.set(key, label);
    }
  }
  return [...labels.values()];
}

export function matchesCatalogStudio(name, query) {
  return studioKey(catalogStudioLabel(name)) === studioKey(catalogStudioLabel(query));
}
