// Guards writing official-facts so a neighboring catalog ID cannot be attached
// to the wrong work. A product may be written only when:
//   1. any catalog code / cid= / work-path code tightly matches the site ID
//      (DMM dealer prefixes stripped; leftover series letters mean a different work);
//   2. title or performers can be confirmed against the site source-record,
//      or titles are cross-language / performers are empty so only the tight
//      catalog match is available (incomparable, not a positive conflict).
// If a catalog code is present and does not tightly match, do not write.
// If performers are listed on both sides and no name matches, do not write.
// If titles share a script and clearly disagree with no name match, do not write.

const HAN = /[\u3400-\u9fff]/u;
const KANA = /[\u3040-\u30ff]/u;
const EDITION_SUFFIX = /^(x|a|b|z|so|hk|hd|bd|4k|8k|vr|dl|tk|ct|set|btk)?$/u;

export function compactCatalog(code) {
  return String(code ?? '').toLowerCase().replace(/[^a-z0-9]/gu, '');
}

export function normalizeCatalogCode(code) {
  let c = compactCatalog(code);
  c = c.replace(/(ct|set)$/u, '');
  if (c.startsWith('tk')) c = c.slice(2);
  c = c.replace(/^[hn]\d+/u, '');
  c = c.replace(/^\d+/u, '');
  if (c.startsWith('tk')) c = c.slice(2);
  c = c.replace(/(ct|set)$/u, '');
  return c;
}

// DMM/FANZA cids commonly zero-pad the trailing number (pppe00453, 1dldss00528, 1sw01065).
// Unpadding must not create a match across a different numeric value (pppe4530 != PPPE-453)
// or leftover series letters (1sdam067 != DAM-067).
export function unpadCatalogNumber(code) {
  const match = String(code ?? '').match(/^([a-z]+)0*([0-9]+)([a-z]*)$/u);
  if (!match) return {base: String(code ?? ''), suffix: ''};
  return {base: `${match[1]}${Number(match[2])}`, suffix: match[3]};
}

export function catalogCodeMatchesWork(workId, code) {
  const key = compactCatalog(workId);
  const normalized = normalizeCatalogCode(code);
  if (!key || !normalized) return false;
  if (normalized === key) return true;
  if (normalized.startsWith(key) && EDITION_SUFFIX.test(normalized.slice(key.length))) return true;
  const work = unpadCatalogNumber(key);
  const catalog = unpadCatalogNumber(normalized);
  if (!work.base || work.base !== catalog.base) return false;
  return catalog.suffix === work.suffix || EDITION_SUFFIX.test(catalog.suffix);
}

export function collectCatalogCodes(facts) {
  const codes = [];
  for (const entry of facts?.catalog_codes ?? []) {
    const code = typeof entry === 'string' ? entry : entry?.code;
    if (code) codes.push(String(code));
  }
  for (const source of facts?.sources ?? []) {
    const url = String(source?.url ?? '');
    const cid = url.match(/[?&/]cid=([^/&]+)/iu);
    if (cid) codes.push(cid[1]);
    for (const path of url.matchAll(/\/(?:works\/detail|product\/product_detail|product|weare)\/([A-Za-z0-9_-]+)/gu)) {
      codes.push(path[1]);
    }
  }
  return codes;
}

export function catalogFactsMatchWork(workId, facts) {
  const codes = collectCatalogCodes(facts);
  if (!codes.length) return {hasCode: false, match: false, codes};
  const match = codes.some((code) => catalogCodeMatchesWork(workId, code));
  return {hasCode: true, match, codes};
}

const NAME_FOLDS = [
  [/の/gu, '之'],
  [/亜/gu, '亞'],
  [/沢/gu, '澤'],
  [/浜/gu, '濱'],
  [/戸/gu, '戶'],
  [/実/gu, '實'],
  [/国/gu, '國'],
  [/学/gu, '學'],
  [/発/gu, '發'],
  [/码/gu, '碼'],
  [/里/gu, '裡'],
];

export function foldText(value) {
  let text = String(value ?? '').normalize('NFKC').replace(/\s+/gu, '').replace(/[・·．。．'’\-_/]/gu, '');
  for (const [from, to] of NAME_FOLDS) text = text.replace(from, to);
  return text.toLowerCase();
}

export function namesMatch(a, b) {
  const fa = foldText(a);
  const fb = foldText(b);
  if (!fa || !fb) return false;
  if (fa === fb || fa.includes(fb) || fb.includes(fa)) return true;
  const runsA = fa.match(/[\u3400-\u9fff]{2,}/gu) ?? [];
  const runsB = fb.match(/[\u3400-\u9fff]{2,}/gu) ?? [];
  for (const x of runsA) {
    for (const y of runsB) {
      if (x.includes(y) || y.includes(x)) return true;
    }
  }
  return false;
}

const TITLE_NOISE = /獨家|限定|配信専用|配信專用|official|fanza|vol\.?\d+|第?\d+[彈弾篇巻集]/giu;

export function titlesMatch(officialTitle, sourceTitle) {
  if (!officialTitle || !sourceTitle) return false;
  const a = foldText(String(officialTitle).replace(TITLE_NOISE, ''));
  const b = foldText(String(sourceTitle).replace(TITLE_NOISE, ''));
  if (!a || !b) return false;
  if (a.includes(b) || b.includes(a)) return true;
  const sharedRun = (left, right) => {
    const runs = left.match(/[\u3400-\u9fff]{2,}/gu) ?? [];
    return runs.some((run) => {
      for (let i = 0; i <= run.length - 2; i += 1) {
        if (right.includes(run.slice(i, i + 2))) return true;
      }
      return false;
    });
  };
  return sharedRun(a, b) || sharedRun(b, a);
}

function scriptFamily(text) {
  // Use the raw string: foldText maps の→之 and would hide Japanese script.
  const raw = String(text ?? '').normalize('NFKC');
  if (KANA.test(raw)) return 'ja';
  if (HAN.test(raw)) return 'han';
  return 'other';
}

function titlesComparable(officialTitle, sourceTitle) {
  if (!officialTitle || !sourceTitle) return false;
  // Only treat clearly Japanese titles as comparable. All-han official titles
  // versus Traditional Chinese source titles share the Han script but are not
  // a reliable conflict signal.
  return scriptFamily(officialTitle) === 'ja' && scriptFamily(sourceTitle) === 'ja';
}

function sourceTitles(source) {
  return [source?.title, source?.original_title_ja, source?.translated_title_zh_tw, source?.sourceTitle]
    .map((value) => (typeof value === 'string' ? value.trim() : ''))
    .filter(Boolean);
}

function sourcePerformers(source) {
  const names = [];
  if (Array.isArray(source?.actress)) names.push(...source.actress);
  if (Array.isArray(source?.performers)) names.push(...source.performers);
  const related = source?.source_relations?.performers ?? [];
  for (const entry of related) {
    if (entry?.source_name) names.push(entry.source_name);
  }
  return names.map((name) => String(name).trim()).filter(Boolean);
}

export function factsAlignWithSiteWork(workId, facts, source = {}) {
  const catalog = catalogFactsMatchWork(workId, facts);
  if (catalog.hasCode && !catalog.match) {
    const shown = catalog.codes.slice(0, 6).join(',');
    return {ok: false, reason: `official catalog code mismatch: ${shown}`};
  }

  const officialTitle = facts?.title_ja ?? '';
  const officialNames = Array.isArray(facts?.performers_ja) ? facts.performers_ja : [];
  const siteTitles = sourceTitles(source);
  const siteNames = sourcePerformers(source);

  const titleOk = siteTitles.some((title) => titlesMatch(officialTitle, title));
  const performerOk = officialNames.some((name) => siteNames.some((site) => namesMatch(name, site)));

  if (titleOk || performerOk) {
    if (!catalog.hasCode) return {ok: true, reason: 'title-or-performer-match'};
    return {ok: true, reason: 'catalog-and-identity-match'};
  }

  if (officialNames.length && siteNames.length) {
    return {ok: false, reason: 'official performers do not match the site work'};
  }

  const comparableTitle = officialTitle && siteTitles.some((title) => titlesComparable(officialTitle, title));
  if (comparableTitle && !titleOk) {
    return {ok: false, reason: 'official title does not match the site work'};
  }

  if (!catalog.hasCode) {
    return {ok: false, reason: 'no tightly matching catalog code, and title/performers could not be confirmed'};
  }

  return {ok: true, reason: 'catalog-match-incomparable-title'};
}

export function catalogMatches(facts, id, source = {}) {
  return factsAlignWithSiteWork(id, facts, source).ok;
}
