#!/usr/bin/env node
// Fetch official-site facts for published works and write data/official-facts/<ID>.json.
//   node scripts/editorial/fetch-official-facts.mjs SNOS-470 MIDA-866 [--write] [--date=YYYY-MM-DD]
//   node scripts/editorial/fetch-official-facts.mjs --ids-file=path.txt [--write]
//   node scripts/editorial/fetch-official-facts.mjs --html-cache-dir=dir [--write]
// Official studio pages are preferred. FANZA product pages are only used as a
// labeled fallback when a cache provides them (or after a Japan-egress fetch).
// Prefix-only studio guesses are written only after a successful official parse.
// Control and exclusion IDs are skipped. Source-record dates are never touched.
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import * as cheerio from 'cheerio';
import {validateOfficialFacts} from '../../src/lib/official-facts-policy.mjs';
import {factsAlignWithSiteWork} from '../../src/lib/official-facts-match.mjs';
import {retainOfficialReleaseHistory} from '../../src/lib/official-release-history.mjs';
import {autoExclusionDecision} from './lib/selection-gate.mjs';

const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
export const compact = (code) => String(code).replace(/-/g, '');
export const STUDIOS = {
  'S1 Style': {label: 'S1 官方作品頁', template: 'eight', url: (c) => `https://s1s1s1.com/works/detail/${compact(c)}`},
  MOODYZ: {label: 'MOODYZ 官方作品頁', template: 'eight', url: (c) => `https://moodyz.com/works/detail/${compact(c)}`},
  'IDEA POCKET': {label: 'IDEA POCKET 官方作品頁', template: 'eight', url: (c) => `https://ideapocket.com/works/detail/${compact(c)}`},
  ATTACKERS: {label: 'ATTACKERS 官方作品頁', template: 'eight', url: (c) => `https://attackers.net/works/detail/${compact(c)}`},
  '瑪丹娜': {label: 'Madonna 官方作品頁', template: 'eight', url: (c) => `https://madonna-av.com/works/detail/${compact(c)}`},
  OPPAI: {label: 'OPPAI 官方作品頁', template: 'eight', url: (c) => `https://oppai-av.com/works/detail/${compact(c)}`},
  ROOKIE: {label: 'ROOKIE 官方作品頁', template: 'eight', url: (c) => `https://rookie-av.jp/works/detail/${compact(c).toLowerCase()}`},
  WANZ: {label: 'WANZ 官方作品頁', template: 'eight', url: (c) => `https://wanz-factory.com/works/detail/${compact(c)}`},
  PREMIUM: {label: 'PREMIUM 官方作品頁', template: 'eight', url: (c) => `https://premium-beauty.com/works/detail/${compact(c)}`},
  'ダスッ！': {label: 'ダスッ！官方作品頁', template: 'eight', url: (c) => `https://dasdas.jp/works/detail/${compact(c).toLowerCase()}`},
  dahlia: {label: 'DAHLIA 官方作品頁', template: 'dahlia', url: (c) => `https://dahlia-av.jp/works/${compact(c).toLowerCase()}/`},
  '本中': {label: '本中 官方作品頁', template: 'eight', url: (c) => `https://honnaka.jp/works/detail/${compact(c)}`},
  '無垢': {label: '無垢 官方作品頁', template: 'eight', url: (c) => `https://muku.tv/works/detail/${compact(c)}`},
  'E-BODY': {label: 'E-BODY 官方作品頁', template: 'eight', url: (c) => `https://www.av-e-body.com/works/detail/${compact(c)}`},
  Fitch: {label: 'Fitch 官方作品頁', template: 'eight', url: (c) => `https://fitch-av.com/works/detail/${compact(c)}`},
  DEEPS: {label: 'DEEP\'S 官方作品頁', template: 'deeps', url: (c) => `https://deeps.net/item/detail.php?${c.toLowerCase()}`},
  // Faleno product slugs are lowercase compact IDs (fns233), not hyphenated (fns-233).
  faleno: {label: 'faleno 官方作品頁', template: 'faleno', url: (c) => `https://faleno.jp/top/works/${compact(c).toLowerCase()}/`, cookie: 'modal=off', unstableFromTw: true},
  // Prestige is a JS app geo-blocked from Taiwan (CloudFront 403). Canonical URL is /goods/{uuid}?skuId=ID.
  prestige: {label: 'PRESTIGE 官方作品頁', template: 'prestige', url: (c) => `https://www.prestige-av.com/goods?searchText=${encodeURIComponent(c)}`, cookie: '__age_auth__=true', geoBlockedFromTw: true},
  Hunter: {label: 'Hunter 官方作品頁', template: 'eight', url: (c) => `https://hhh-av.com/works/detail/${compact(c)}`, prefixes: /^(HUNT|HUBLK|HHF|HHH)/u},
  kawaii: {label: 'kawaii 官方作品頁', template: 'eight', url: (c) => `https://kawaiikawaii.jp/works/detail/${compact(c)}`, prefixes: /^CAWB$/u},
  'ビビアン': {label: 'ビビアン 官方作品頁', template: 'eight', url: (c) => `https://bibian-av.com/works/detail/${compact(c)}`, prefixes: /^BBAN$/u},
  SOD: {label: 'SOD 官方作品頁', template: 'sod', url: (c) => `https://sod-select.com/item/${c.toLowerCase()}`, prefixes: /^(START|SDAM|SDJS|SDDE|SDMM|SDAB|SDMF|SDNM|KUSE)$/u},
  // Product path is /all/{lowercase-id}/. WordPress Age Gate accepts age_gate=18.
  'Natural High': {label: 'Natural High 官方作品頁', template: 'naturalhigh', url: (c) => `https://www.naturalhigh.co.jp/all/${c.toLowerCase()}/`, cookie: 'age_gate=18', prefixes: /^NHDTC$/u},
  // HTTPS item.php?id={ID}. Empty stubs use 1970-01-01 / blank 品番 and must not be treated as official facts.
  gloryquest: {label: 'GloryQuest 官方作品頁', template: 'gloryquest', url: (c) => `https://www.gloryquest.tv/item.php?id=${c}`, prefixes: /^(GVH|MVG|NVH)$/u},
};

export const STUDIO_ALIASES = {
  DAHLIA: 'dahlia',
  Dahlia: 'dahlia',
  'ダリア': 'dahlia',
  "DEEP'S": 'DEEPS',
  'DEEP’S': 'DEEPS',
  "DEEP'S ": 'DEEPS',
  FALENO: 'faleno',
  Faleno: 'faleno',
  PRESTIGE: 'prestige',
  Prestige: 'prestige',
  'プレステージ': 'prestige',
  ハンター: 'Hunter',
  hunter: 'Hunter',
  HHH: 'Hunter',
  Kawaii: 'kawaii',
  KAWAII: 'kawaii',
  bibian: 'ビビアン',
  BIBIAN: 'ビビアン',
  'SODクリエイト': 'SOD',
  'SOD Create': 'SOD',
  sod: 'SOD',
  'ナチュラルハイ': 'Natural High',
  'NATURAL HIGH': 'Natural High',
  NATURALHIGH: 'Natural High',
  'Glory Quest': 'gloryquest',
  GloryQuest: 'gloryquest',
  'グローリークエスト': 'gloryquest',
};

export const PREFIX_HINTS = {
  DLDSS: 'dahlia',
  MUDR: '無垢',
  FNS: 'faleno',
  FCDSS: 'faleno',
  ABF: 'prestige',
  HMN: '本中',
  DVMM: 'DEEPS',
  DVDMS: 'DEEPS',
  HUNTC: 'Hunter',
  HUBLK: 'Hunter',
  HHF: 'Hunter',
  CAWB: 'kawaii',
  BBAN: 'ビビアン',
  START: 'SOD',
  SDAM: 'SOD',
  SDJS: 'SOD',
  SDDE: 'SOD',
  SDMM: 'SOD',
  SDAB: 'SOD',
  SDMF: 'SOD',
  SDNM: 'SOD',
  KUSE: 'SOD',
  NHDTC: 'Natural High',
  GVH: 'gloryquest',
  MVG: 'gloryquest',
  NVH: 'gloryquest',
};

const DATE_LABELS = {
  '発売日': ['official_release', '官方發售日'],
  'DVD発売日': ['dvd_release', '日本 DVD 發售日'],
  '配信開始日': ['distribution_start', '官方配信開始日'],
  '配信日': ['distribution_start', '官方配信開始日'],
  '出品日': ['official_release', '官方出品日'],
};
const PERFORMER_LABELS = ['女優', '出演女優', '出演', '出演者'];
const isoDate = (text) => {
  const m = String(text ?? '').match(/(\d{4})[年/.-](\d{1,2})[月/.-](\d{1,2})/u);
  return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : null;
};
const blank = (text) => !text || /^[-－ー—–\s]*$/u.test(text);

export function parseMinutes(text) {
  const s = String(text ?? '').trim();
  const asMinutes = s.match(/(\d+)\s*分/u);
  if (asMinutes) return Number(asMinutes[1]);
  const hms = s.match(/(\d+):(\d{2}):(\d{2})/u);
  if (hms) return Math.round((Number(hms[1]) * 3600 + Number(hms[2]) * 60 + Number(hms[3])) / 60);
  const hm = s.match(/^(\d+):(\d{2})$/u);
  if (hm) return Number(hm[1]) * 60 + Number(hm[2]);
  return null;
}

export function idPrefix(id) {
  return String(id ?? '').split('-')[0].toUpperCase();
}

export function studioAcceptsId(studioKey, id) {
  const studio = STUDIOS[studioKey];
  if (!studio?.prefixes) return true;
  return studio.prefixes.test(idPrefix(id));
}

export function resolveStudioKey(id, sourceStudio) {
  const raw = String(sourceStudio ?? '').trim();
  if (raw && STUDIOS[raw] && studioAcceptsId(raw, id)) return raw;
  if (raw && STUDIO_ALIASES[raw] && STUDIOS[STUDIO_ALIASES[raw]] && studioAcceptsId(STUDIO_ALIASES[raw], id)) {
    return STUDIO_ALIASES[raw];
  }
  const hinted = PREFIX_HINTS[idPrefix(id)];
  if (hinted && STUDIOS[hinted] && studioAcceptsId(hinted, id)) return hinted;
  return null;
}

export function isPrefixOnlyGuess(id, sourceStudio) {
  const raw = String(sourceStudio ?? '').trim();
  if (raw && (STUDIOS[raw] || (STUDIO_ALIASES[raw] && STUDIOS[STUDIO_ALIASES[raw]]))) {
    const key = STUDIOS[raw] ? raw : STUDIO_ALIASES[raw];
    if (studioAcceptsId(key, id)) return false;
  }
  return Boolean(PREFIX_HINTS[idPrefix(id)]);
}

export async function loadSkipIds(root = new URL('../../', import.meta.url)) {
  const groups = JSON.parse(await readFile(new URL('docs/upgrade-2026-11-29/groups.json', root), 'utf8'));
  const pick = (key) => {
    const value = groups[key];
    const list = Array.isArray(value) ? value : value?.ids ?? value?.works ?? [];
    return list.map((item) => (typeof item === 'string' ? item : item.id ?? item.ID)).filter(Boolean);
  };
  return new Set([...pick('control'), ...pick('excluded'), ...pick('excluded_and_published')]);
}

const cookieFor = (url, studio) => {
  if (studio?.cookie) return studio.cookie;
  try {
    const host = new URL(url).hostname;
    if (host.endsWith('faleno.jp')) return 'modal=off';
    if (host.endsWith('prestige-av.com')) return '__age_auth__=true';
    if (host.endsWith('naturalhigh.co.jp')) return 'age_gate=18';
    if (host.endsWith('dmm.co.jp') || host.endsWith('fanza.jp') || host.includes('fanza')) return 'ckcy=1; age_check_done=1';
  } catch { /* ignore */ }
  return 'age_check=1';
};

export async function getHtml(url, {studio, timeoutMs = 20000} = {}) {
  const cookie = cookieFor(url, studio);
  for (const attempt of [1, 2, 3]) {
    try {
      const res = await fetch(url, {
        headers: {'user-agent': UA, 'accept-language': 'ja', cookie},
        redirect: 'follow',
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (res.status === 200) return {html: await res.text(), status: 200, finalUrl: res.url};
      if (res.status === 404 || res.status === 403) return {html: null, status: res.status, finalUrl: res.url};
    } catch { /* retry */ }
    await new Promise((resolve) => setTimeout(resolve, 800 * attempt));
  }
  return {html: null, status: 0, finalUrl: url};
}

const addRow = (rows, label, text, version = null, href = null) => {
  const cleanLabel = String(label ?? '').replace(/[：:]\s*$/u, '').replace(/\s+/gu, '').trim();
  const cleanText = String(text ?? '').replace(/\s+/gu, ' ').trim();
  if (!cleanLabel) return;
  (rows[cleanLabel] ??= []).push({version, text: cleanText, href});
};

export function collectRows($) {
  const rows = {};
  $('tr').each((_, tr) => {
    const cells = $(tr).children('th,td');
    if (cells.length >= 2) {
      addRow(rows, $(cells[0]).text(), $(cells[1]).text(), null, $(cells[1]).find('a').first().attr('href') ?? null);
    }
  });
  $('dt').each((_, dt) => {
    const dd = $(dt).next('dd');
    if (dd.length) addRow(rows, $(dt).text(), dd.text(), null, dd.find('a').first().attr('href') ?? null);
  });
  $('li.clearfix, li').each((_, li) => {
    const label = $(li).find('span, .th, dt').first().text();
    const text = $(li).find('p, .td, dd, a').first().text() || $(li).clone().children('span, .th, dt').remove().end().text();
    if (label) addRow(rows, label, text, null, $(li).find('a').first().attr('href') ?? null);
  });
  return rows;
}

export function parseEight($) {
  const out = {title: $('.p-workPage__title').first().text().trim(), rows: {}};
  $('.p-workPage__table > .item').each((_, row) => {
    const label = $(row).children('.th').text().trim();
    const items = [];
    $(row).find('.item').each((__, item) => {
      const version = $(item).find('.c-tag02').first().text().trim() || null;
      const text = ($(item).find('a.c-tag').first().text() || $(item).find('p').first().clone().children().remove().end().text()).trim();
      const href = $(item).find('a').first().attr('href') ?? null;
      if (text || href) items.push({version, text, href});
    });
    if (!items.length) {
      const text = $(row).children('.td').text().trim();
      if (text) items.push({version: null, text, href: null});
    }
    if (label) out.rows[label] = items;
  });
  out.description = $('meta[name="description"]').attr('content') ?? '';
  return out;
}

export function parseDahlia($) {
  const rows = {};
  const seen = new Set();
  $('li.clearfix').each((_, li) => {
    const label = $(li).find('span').first().text().trim();
    const text = $(li).find('p').first().text().trim();
    const key = `${label}|${isoDate(text) ?? text}`;
    if (!label || seen.has(key)) return;
    seen.add(key);
    (rows[label] ??= []).push({version: null, text, href: $(li).find('a').first().attr('href') ?? null});
  });
  return {title: $('h1').first().text().trim(), rows, description: $('meta[name="description"]').attr('content') ?? ''};
}

export function parseDeeps($) {
  const rows = {};
  $('th').each((_, th) => {
    const label = $(th).text().replace(/\s+/gu, ' ').trim();
    const text = $(th).next('td').text().replace(/\s+/gu, ' ').trim();
    if (!label) return;
    (rows[label] ??= []).push({version: null, text, href: $(th).next('td').find('a').first().attr('href') ?? null});
  });
  const title = ($('h1').first().text() || $('title').first().text().split('|')[0] || '').replace(/\s+/gu, ' ').trim();
  return {title, rows, description: $('meta[name="description"]').attr('content') ?? ''};
}

const pageTitle = ($, fallbackSplit = /[|｜]/u) => {
  const h1 = $('h1').first().text().replace(/\s+/gu, ' ').trim();
  const title = $('title').first().text().split(fallbackSplit)[0].replace(/\s+/gu, ' ').trim();
  return h1 || title || '';
};

export function parseFaleno($) {
  const parsed = parseDahlia($);
  const collected = collectRows($);
  parsed.rows = Object.keys(parsed.rows).length ? parsed.rows : collected;
  for (const [label, items] of Object.entries(collected)) {
    if (!parsed.rows[label]) parsed.rows[label] = items;
  }
  parsed.title = pageTitle($) || parsed.title;
  parsed.description = $('meta[name="description"]').attr('content') ?? parsed.description ?? '';
  return parsed;
}

export function parsePrestige($) {
  const rows = collectRows($);
  const labels = [...Object.keys(DATE_LABELS), '収録時間', '監督', 'シリーズ', 'メーカー', 'レーベル', '品番', '出演者', '出演女優', '女優'];
  $('*').each((_, el) => {
    const own = $(el).clone().children().remove().end().text().replace(/\s+/gu, '').trim();
    const match = labels.find((label) => own === label || own === `${label}：` || own === `${label}:`);
    if (!match) return;
    const sibling = $(el).next();
    const text = (sibling.text() || $(el).parent().clone().children().first().remove().end().text()).replace(/\s+/gu, ' ').trim();
    if (text && !(rows[match] ?? []).some((item) => item.text === text)) addRow(rows, match, text);
  });
  const h1s = $('h1').map((_, el) => $(el).text().replace(/\s+/gu, ' ').trim()).get().filter(Boolean);
  let title = h1s.find((text) => !/^PRESTIGE/i.test(text) && text.length > 2) || h1s.at(-1) || pageTitle($);
  title = title.replace(/^(新作|予約)\s+/u, '').trim();
  const actress = [];
  $('a[href*="actress="]').each((_, a) => {
    const name = $(a).text().replace(/\s+/gu, ' ').trim();
    if (name && !actress.includes(name)) actress.push(name);
  });
  if (actress.length) {
    rows['出演者'] = actress.map((name) => ({version: null, text: name, href: null}));
    delete rows['出演'];
    delete rows['女優'];
  }
  return {title, rows, description: $('meta[name="description"]').attr('content') ?? ''};
}

export function parseSod($) {
  const parsed = parseDeeps($);
  parsed.title = pageTitle($, /[-|｜]/u) || parsed.title;
  return parsed;
}

export function parseNaturalHigh($) {
  const rows = collectRows($);
  if (!rows['シリーズ'] && rows['シリーズ作品']) rows['シリーズ'] = rows['シリーズ作品'];
  return {title: pageTitle($), rows, description: $('meta[name="description"]').attr('content') ?? ''};
}

const dropEmptyOfficialRow = (rows, label) => {
  if (!rows[label]) return;
  rows[label] = rows[label].filter((item) => {
    const text = String(item.text ?? '').trim();
    if (blank(text)) return false;
    if (isoDate(text) === '1970-01-01') return false;
    if (/^分$/u.test(text)) return false;
    return true;
  });
  if (!rows[label].length) rows[label] = [];
};

export function parseGloryQuest($) {
  const rows = collectRows($);
  $('span.mds').each((_, el) => {
    const label = $(el).text().replace(/\s+/gu, '').trim();
    if (label !== '出演') return;
    const names = [];
    $(el).parent().find('a').each((__, a) => {
      const name = $(a).text().replace(/\s+/gu, ' ').trim();
      if (name && !names.includes(name)) names.push(name);
    });
    if (names.length) rows['出演'] = names.map((name) => ({version: null, text: name, href: null}));
  });
  for (const label of ['発売日', '収録時間', '品番', '監督', 'シリーズ', '出演', '定価']) {
    dropEmptyOfficialRow(rows, label);
  }
  let title = $('h1').first().text().replace(/\s+/gu, ' ').trim();
  if (!title || /出演【】/u.test(title)) {
    const fromTitle = $('title').first().text().replace(/\s+/gu, ' ').trim();
    title = /出演【】/u.test(fromTitle) ? '' : fromTitle.split(/[|｜]/u)[0].replace(/\s*DVD.*$/u, '').trim();
  }
  return {title, rows, description: $('meta[name="description"]').attr('content') ?? ''};
}

export function parseFanza($) {
  const parsed = parseDeeps($);
  const collected = collectRows($);
  for (const [label, items] of Object.entries(collected)) {
    if (!parsed.rows[label]) parsed.rows[label] = items;
  }
  let title = $('h1#title, h1').first().text().replace(/\s+/gu, ' ').trim();
  if (!title) title = pageTitle($, /\s*-\s*(?:アダルト|FANZA|DMM)/u);
  parsed.title = title.replace(/\s*-\s*(?:アダルト.*|FANZA.*)$/u, '').trim();
  parsed.description = $('meta[name="description"]').attr('content') ?? '';
  return parsed;
}

const fillPending = (facts) => {
  const empties = {
    title_ja: !facts.title_ja,
    performers_ja: facts.performers_ja.length === 0,
    dates: facts.dates.length === 0,
    runtimes: facts.runtimes.length === 0,
    director: facts.director_status === 'pending',
    series: facts.series_status === 'pending',
  };
  facts.pending = Object.entries(empties).filter(([, empty]) => empty).map(([field]) => field);
  return facts;
};

const rowsToParts = (rows, sourceIndex) => {
  const dates = [];
  for (const [label, [type, zh]] of Object.entries(DATE_LABELS)) {
    for (const item of rows[label] ?? []) {
      const value = isoDate(item.href ?? '') ?? isoDate(item.text);
      if (value && !dates.some((d) => d.type === type && d.value === value && d.source === sourceIndex)) {
        dates.push({type, label: zh, value, source: sourceIndex});
      }
    }
  }
  const runtimes = [];
  for (const item of rows['収録時間'] ?? []) {
    const minutes = parseMinutes(item.text);
    const version = item.version ?? '官方頁';
    if (minutes && !runtimes.some((entry) => entry.minutes === minutes && entry.version === version && entry.source === sourceIndex)) {
      runtimes.push({version, minutes, source: sourceIndex});
    }
  }
  const performers = PERFORMER_LABELS.flatMap((label) => rows[label] ?? []).map((item) => item.text).filter((name) => !blank(name));
  const director = (rows['監督'] ?? []).map((item) => item.text).find((name) => !blank(name)) ?? null;
  const series = (rows['シリーズ'] ?? []).map((item) => item.text).find((name) => !blank(name)) ?? null;
  const catalogCodes = [...(rows['品番'] ?? []), ...(rows['品番/価格'] ?? [])]
    .map((item) => ({version: item.version ?? '官方頁', code: String(item.text).split(/[\/\s]/u)[0]}))
    .filter((item) => item.code);
  const rowStatus = (field, value) => (value ? 'listed' : Object.hasOwn(rows, field) ? 'unlisted' : 'pending');
  return {
    dates, runtimes, performers, director, series, catalogCodes,
    directorStatus: rowStatus('監督', director),
    seriesStatus: rowStatus('シリーズ', series),
  };
};

export function buildFacts({id, studioKey, url, parsed, checkedAt, sourceLabel}) {
  const studio = studioKey ? STUDIOS[studioKey] : null;
  const label = sourceLabel ?? studio?.label ?? '片商官網';
  const parts = rowsToParts(parsed.rows, 0);
  const titleJa = blank(parsed.title) ? null : parsed.title;
  const facts = fillPending({
    schema_version: 1,
    id,
    checked_at: checkedAt,
    title_ja: titleJa,
    performers_ja: parts.performers,
    dates: parts.dates,
    runtimes: parts.runtimes,
    director: parts.director,
    director_status: parts.directorStatus,
    series: parts.series,
    series_status: parts.seriesStatus,
    catalog_codes: parts.catalogCodes,
    sources: [{label, url, checked_at: checkedAt}],
    pending: [],
    fetch_status: 'read',
  });
  return facts;
}

export function mergeFanzaFacts(facts, {parsed, url, checkedAt}) {
  const sourceIndex = facts.sources.length;
  facts.sources.push({label: 'FANZA 商品頁', url, checked_at: checkedAt});
  const parts = rowsToParts(parsed.rows, sourceIndex);
  const listings = [];
  if (facts.director) listings.push({value: facts.director, source: 0, status: facts.director_status});
  if (parts.director && parts.director !== facts.director) {
    listings.push({value: parts.director, source: sourceIndex, status: 'listed'});
  } else if (!parts.director && Object.hasOwn(parsed.rows, '監督') && facts.director) {
    listings.push({value: null, source: sourceIndex, status: 'unlisted'});
  }
  for (const date of parts.dates) {
    if (!facts.dates.some((entry) => entry.type === date.type && entry.value === date.value)) facts.dates.push(date);
  }
  for (const runtime of parts.runtimes) {
    if (!facts.runtimes.some((entry) => entry.minutes === runtime.minutes && entry.version === runtime.version)) {
      facts.runtimes.push(runtime);
    }
  }
  if (!facts.title_ja && !blank(parsed.title)) facts.title_ja = parsed.title;
  for (const name of parts.performers) {
    if (!facts.performers_ja.includes(name)) facts.performers_ja.push(name);
  }
  if (!facts.director && parts.director) {
    facts.director = parts.director;
    facts.director_status = 'listed';
  }
  if (!facts.series && parts.series) {
    facts.series = parts.series;
    facts.series_status = 'listed';
  } else if (facts.series_status === 'pending' && Object.hasOwn(parsed.rows, 'シリーズ')) {
    facts.series_status = parts.seriesStatus;
    facts.series = parts.series;
  }
  for (const code of parts.catalogCodes) {
    if (!facts.catalog_codes.some((entry) => entry.code === code.code)) facts.catalog_codes.push(code);
  }
  if (listings.length > 1) facts.director_listings = listings;
  facts.checked_at = checkedAt;
  delete facts.unreadable_reason;
  facts.fetch_status = 'read';
  return fillPending(facts);
}

export function unreadableFacts({id, url, label, checkedAt, reason}) {
  return fillPending({
    schema_version: 1,
    id,
    checked_at: checkedAt,
    title_ja: null,
    performers_ja: [],
    dates: [],
    runtimes: [],
    director: null,
    director_status: 'pending',
    series: null,
    series_status: 'pending',
    catalog_codes: [],
    sources: [{label: `${label}（未能讀取官方頁）`, url, checked_at: checkedAt}],
    pending: [],
    fetch_status: 'unreadable',
    unreadable_reason: reason,
  });
}

const looksLikeWorkPage = (html, parsed) => {
  if (!html) return false;
  if (/404 Not Found|ページが見つかりません|指定されたページが見つかりません|このページはお住まいの地域/u.test(html) && !parsed?.title) return false;
  const title = parsed?.title ?? '';
  if (title === '404' || /just a moment|403 forbidden|年齢チェック|年齢認証/iu.test(title)) return false;
  const hasRows = parsed && Object.keys(parsed.rows ?? {}).length > 0;
  const hasFacts = Boolean(parsed && (
    (parsed.rows['発売日'] ?? []).length
    || (parsed.rows['出品日'] ?? []).length
    || (parsed.rows['配信日'] ?? []).length
    || (parsed.rows['収録時間'] ?? []).length
    || (parsed.rows['監督'] ?? []).length
  ));
  return hasRows && (hasFacts || Boolean(title));
};

export function parseOfficialPage(studio, html) {
  const $ = cheerio.load(html);
  if (studio?.template === 'dahlia') return parseDahlia($);
  if (studio?.template === 'deeps' || studio?.template === 'sod') return studio.template === 'sod' ? parseSod($) : parseDeeps($);
  if (studio?.template === 'eight') return parseEight($);
  if (studio?.template === 'faleno') return parseFaleno($);
  if (studio?.template === 'prestige') return parsePrestige($);
  if (studio?.template === 'naturalhigh') return parseNaturalHigh($);
  if (studio?.template === 'gloryquest') return parseGloryQuest($);
  if (studio?.template === 'fanza') return parseFanza($);
  const eight = parseEight($);
  if (Object.keys(eight.rows).length) return eight;
  const deeps = parseDeeps($);
  if (Object.keys(deeps.rows).length) return deeps;
  return {title: pageTitle($), rows: collectRows($), description: $('meta[name="description"]').attr('content') ?? ''};
}

const rejectUnlessAligned = (report, id, facts, source) => {
  const aligned = factsAlignWithSiteWork(id, facts, source);
  if (aligned.ok) return false;
  report.push({id, status: 'skipped', reason: aligned.reason});
  return true;
};

async function loadHtmlCache(cacheDir, id) {
  if (!cacheDir) return null;
  try { return JSON.parse(await readFile(join(cacheDir, `${id}.json`), 'utf8')); }
  catch { return null; }
}

async function main() {
  const args = process.argv.slice(2);
  const write = args.includes('--write');
  const writeUnreadable = args.includes('--write-unreadable');
  const checkedAt = args.find((a) => a.startsWith('--date='))?.slice(7) ?? new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
  const fileArg = args.find((a) => a.startsWith('--ids-file='))?.slice(11);
  const cacheDir = args.find((a) => a.startsWith('--html-cache-dir='))?.slice(17) ?? null;
  let ids = args.filter((a) => !a.startsWith('--'));
  if (fileArg) {
    const text = await readFile(fileArg, 'utf8');
    ids = [...ids, ...text.split(/\s+/u).map((item) => item.trim()).filter(Boolean)];
  }
  const skip = await loadSkipIds();
  const report = [];
  for (const id of ids) {
    if (skip.has(id)) { report.push({id, status: 'skipped', reason: 'control or exclusion id'}); continue; }
    let source;
    try { source = JSON.parse(await readFile(`data/source-records/${id}.json`, 'utf8')); }
    catch { report.push({id, status: 'skipped', reason: 'missing source record'}); continue; }
    const prefixOnly = isPrefixOnlyGuess(id, source.studio);
    const studioKey = resolveStudioKey(id, source.studio);
    const studio = studioKey ? STUDIOS[studioKey] : null;
    const cache = await loadHtmlCache(cacheDir, id);
    const fanzaOnlyCache = cache?.fanza?.html ? cache.fanza : null;
    const existingPath = `data/official-facts/${id}.json`;
    let existing = null;
    try { existing = JSON.parse(await readFile(existingPath, 'utf8')); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
    const save = async (record) => {
      if (!write) return;
      const updated = retainOfficialReleaseHistory(existing, record);
      if (existing?.cover_comparison) {
        const rating = existing.cover_comparison;
        const previousSource = existing.sources.find(({url, label}) => url === rating.source && label === rating.source_label);
        if (previousSource && !updated.sources.some(({url, label}) => url === rating.source && label === rating.source_label)) {
          updated.sources.push(previousSource);
        }
        updated.cover_comparison = rating;
        // An incompatible cast correction must not silently invalidate or remove a rating.
        validateOfficialFacts(updated, id);
      }
      await writeFile(existingPath, `${JSON.stringify(updated, null, 2)}\n`);
    };
    if (!studio) {
      if (fanzaOnlyCache) {
        const parsedFanza = parseOfficialPage({template: 'fanza'}, fanzaOnlyCache.html);
        if (looksLikeWorkPage(fanzaOnlyCache.html, parsedFanza)) {
          const empty = unreadableFacts({id, url: fanzaOnlyCache.url, label: 'FANZA 商品頁', checkedAt, reason: 'no official studio page mapped'});
          empty.sources = [];
          empty.fetch_status = 'read';
          delete empty.unreadable_reason;
          const merged = mergeFanzaFacts(empty, {parsed: parsedFanza, url: fanzaOnlyCache.url, checkedAt: fanzaOnlyCache.fetched_at ?? checkedAt});
          if (merged.fetch_status === 'read' && (merged.dates.length || merged.runtimes.length || merged.title_ja)) {
            if (rejectUnlessAligned(report, id, merged, source)) continue;
            const minor = autoExclusionDecision({title: `${merged.title_ja ?? ''}`, description: ''});
            if (minor.excluded) { report.push({id, status: 'skipped-minor', reason: `official text states a minor/school-age role (${minor.terms.join(',')})`}); continue; }
            validateOfficialFacts(merged, id);
            await save(merged);
            report.push({id, status: write ? 'written-fanza-fallback' : 'ok-fanza-fallback', pending: merged.pending, title_ja: merged.title_ja, fetch_status: merged.fetch_status, sources: merged.sources.map((s) => s.label)});
            continue;
          }
        }
      }
      report.push({id, status: 'skipped', reason: `no reachable official site mapped for studio "${source.studio || ''}"`});
      continue;
    }
    const url = cache?.official?.url || studio.url(id);
    let html = cache?.official?.html ?? null;
    let fetchStatus = html ? 200 : null;
    let finalUrl = url;
    if (!html) {
      const fetched = await getHtml(url, {studio});
      html = fetched.html;
      fetchStatus = fetched.status;
      finalUrl = fetched.finalUrl || url;
    }
    const keepExistingReadable = () => existing?.fetch_status === 'read' || (existing && existing.fetch_status !== 'unreadable' && (existing.dates?.length || existing.runtimes?.length));
    const fanzaCache = cache?.fanza?.html ? cache.fanza : null;

    const applyFanza = (facts) => {
      if (!fanzaCache) return facts;
      const parsedFanza = parseOfficialPage({template: 'fanza'}, fanzaCache.html);
      if (!looksLikeWorkPage(fanzaCache.html, parsedFanza)) return facts;
      return mergeFanzaFacts(facts, {parsed: parsedFanza, url: fanzaCache.url, checkedAt: fanzaCache.fetched_at ?? checkedAt});
    };

    if (!html) {
      const reason = `official page not fetchable: ${url}` + (fetchStatus ? ` (HTTP ${fetchStatus})` : '');
      if (keepExistingReadable()) { report.push({id, status: 'kept-existing', reason}); continue; }
      if (fanzaCache) {
        const empty = unreadableFacts({id, url, label: studio.label, checkedAt, reason});
        empty.sources = [];
        empty.fetch_status = 'read';
        delete empty.unreadable_reason;
        const merged = applyFanza(empty);
        if (merged.fetch_status === 'read' && (merged.dates.length || merged.runtimes.length || merged.title_ja)) {
          if (rejectUnlessAligned(report, id, merged, source)) continue;
          const minor = autoExclusionDecision({title: `${merged.title_ja ?? ''}`, description: ''});
          if (minor.excluded) { report.push({id, status: 'skipped-minor', reason: `official text states a minor/school-age role (${minor.terms.join(',')})`}); continue; }
          validateOfficialFacts(merged, id);
          await save(merged);
          report.push({id, status: write ? 'written-fanza-fallback' : 'ok-fanza-fallback', pending: merged.pending, title_ja: merged.title_ja, fetch_status: merged.fetch_status, sources: merged.sources.map((s) => s.label)});
          continue;
        }
      }
      if (prefixOnly && !writeUnreadable) {
        report.push({id, status: 'skipped-unconfirmed', reason: `prefix-only guess; official page not confirmed (${reason})`});
        continue;
      }
      if ((studio.geoBlockedFromTw || studio.unstableFromTw) && !writeUnreadable) {
        report.push({id, status: 'blocked-geo', reason, http: fetchStatus});
        continue;
      }
      const facts = unreadableFacts({id, url, label: studio.label, checkedAt, reason});
      validateOfficialFacts(facts, id);
      await save(facts);
      report.push({id, status: write ? 'written-unreadable' : 'unreadable', reason});
      continue;
    }
    const parsed = parseOfficialPage(studio, html);
    if (!looksLikeWorkPage(html, parsed)) {
      const reason = `official page did not expose work fields: ${finalUrl}`;
      if (keepExistingReadable()) { report.push({id, status: 'kept-existing', reason}); continue; }
      if (fanzaCache) {
        const empty = unreadableFacts({id, url: finalUrl, label: studio.label, checkedAt, reason});
        empty.sources = [];
        empty.fetch_status = 'read';
        delete empty.unreadable_reason;
        const merged = applyFanza(empty);
        if (merged.fetch_status === 'read' && (merged.dates.length || merged.runtimes.length || merged.title_ja)) {
          if (rejectUnlessAligned(report, id, merged, source)) continue;
          validateOfficialFacts(merged, id);
          await save(merged);
          report.push({id, status: write ? 'written-fanza-fallback' : 'ok-fanza-fallback', pending: merged.pending, title_ja: merged.title_ja});
          continue;
        }
      }
      if (prefixOnly && !writeUnreadable) {
        report.push({id, status: 'skipped-unconfirmed', reason});
        continue;
      }
      const facts = unreadableFacts({id, url: finalUrl, label: studio.label, checkedAt, reason});
      validateOfficialFacts(facts, id);
      await save(facts);
      report.push({id, status: write ? 'written-unreadable' : 'unreadable', reason});
      continue;
    }
    let facts = buildFacts({id, studioKey, url: finalUrl, parsed, checkedAt});
    facts = applyFanza(facts);
    if (rejectUnlessAligned(report, id, facts, source)) continue;
    const minor = autoExclusionDecision({title: `${parsed.title}`, description: parsed.description});
    if (minor.excluded) { report.push({id, status: 'skipped-minor', reason: `official text states a minor/school-age role (${minor.terms.join(',')})`}); continue; }
    const srcNames = new Set(source.actress ?? []);
    const overlap = facts.performers_ja.filter((name) => srcNames.has(name)).length;
    const checks = {
      performers_vs_source: !facts.performers_ja.length ? 'official-empty' : overlap === facts.performers_ja.length && overlap === srcNames.size ? 'match' : overlap > 0 ? 'partial' : 'differs',
      source_release_date: source.release_date,
      official_dates: facts.dates.map((d) => `${d.type}:${d.value}`),
    };
    validateOfficialFacts(facts, id);
    await save(facts);
    report.push({id, status: write ? 'written' : 'ok', checks, pending: facts.pending, title_ja: facts.title_ja, fetch_status: facts.fetch_status, url: finalUrl});
  }
  console.log(JSON.stringify(report, null, 2));
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) await main();
