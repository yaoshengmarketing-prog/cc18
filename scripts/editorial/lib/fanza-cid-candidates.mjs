const COMMON_VENDORS = ['', '1', '118', 'h_118', 'h_019', 'h_047', 'h_113', 'h_173'];

// Additional vendors observed in data/official-facts catalog_codes for the
// same label and work number, ordered by frequency, then by prefix for ties.
const VENDORS_BY_LABEL = new Map(Object.entries({
  alog: ['h_491'],
  ambi: ['h_237'],
  awaw: ['h_1819'],
  bank: ['h_1495'],
  c: ['140'],
  clot: ['h_237'],
  cnstv: ['h_1472'],
  dfdm: ['2'],
  dfe: ['2'],
  doks: ['36', 'h_139'],
  dsjh: ['36'],
  ebwh: ['9'],
  ecb: ['2'],
  embm: ['h_1650'],
  erofv: ['h_1472'],
  fera: ['h_086'],
  fnew: ['h_491'],
  fsbk: ['h_491'],
  gns: ['h_1596'],
  goji: ['h_1729'],
  gs: ['140'],
  gvg: ['13', '7'],
  hez: ['59'],
  hmn: ['9'],
  hnhu: ['h_1658'],
  hodv: ['41', '5642'],
  honb: ['h_1133'],
  hrsm: ['h_1745'],
  hsm: ['h_458'],
  instv: ['h_1472'],
  knmb: ['h_491'],
  marn: ['5050'],
  marr: ['5050'],
  mbmh: ['h_460'],
  mcsr: ['57'],
  mida: ['9'],
  mide: ['9'],
  midv: ['9'],
  milk: ['h_1240'],
  mxgs: ['h_068'],
  nact: ['h_237'],
  neo: ['433'],
  nine: ['h_1133'],
  nld: ['24'],
  nmsl: ['h_1814'],
  orecs: ['h_1732'],
  otin: ['h_1133'],
  pako: ['h_1133'],
  pdvij: ['48'],
  pred: ['9'],
  prian: ['5389'],
  pts: ['h_021'],
  pym: ['h_283'],
  qbd: ['24'],
  rebd: ['h_346'],
  skmj: ['h_1324'],
  smra: ['2'],
  snis: ['9'],
  snos: ['9'],
  sone: ['9'],
  spone: ['9'],
  ssis: ['9'],
  stsk: ['h_1605'],
  stvf: ['h_1472'],
  t: ['55'],
  tend: ['h_1753'],
  tenn: ['h_491'],
  totk: ['h_1133'],
  umd: ['125'],
  yako: ['h_1133'],
  yst: ['540'],
  zooo: ['h_1515'],
  zrk: ['h_1293'],
}));

// GIGA's older 着ぐるみ products reuse these numbers. Block the known
// product IDs even if the API returns one for a different candidate.
const KNOWN_DIFFERENT_PRODUCTS = new Map([
  ['TKG-003', /^h_173tkg0*3$/iu],
  ['TKG-004', /^h_173tkg0*4$/iu],
]);

export function isKnownDifferentFanzaProduct(workId, cid) {
  return KNOWN_DIFFERENT_PRODUCTS.get(workId.toUpperCase())?.test(cid) ?? false;
}

export function fanzaCids(workId) {
  const [label, number] = workId.toLowerCase().split('-');
  const numbers = new Set([number, number.padStart(5, '0')]);
  // Only try additional vendors for their observed labels. The common
  // vendors retain their relative order for every work.
  const vendors = [...(VENDORS_BY_LABEL.get(label) ?? []), ...COMMON_VENDORS];
  return [...new Set(vendors.flatMap((vendor) =>
    [...numbers].map((value) => `${vendor}${label}${value}`),
  ))].filter((cid) => !isKnownDifferentFanzaProduct(workId, cid));
}
