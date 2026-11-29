#!/usr/bin/env node
// Fetch official-site facts for published works and write data/official-facts/<ID>.json.
//   node scripts/editorial/fetch-official-facts.mjs SNOS-470 MIDA-866 [--write] [--date=YYYY-MM-DD]
//   node scripts/editorial/fetch-official-facts.mjs --ids-file=path.txt [--write]
// Only studio official sites listed in STUDIOS are used. FANZA/DMM is not used:
// the owner's PC is geo-blocked and the box hits the age gate, so it is not a
// stable official source from our current networks. Nothing is guessed.
// Failed reads write fetch_status=unreadable (or keep an existing readable file).
// Source-record dates are never touched. Control and exclusion IDs are skipped.
import {readFile, writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import * as cheerio from 'cheerio';
import {validateOfficialFacts} from '../../src/lib/official-facts-policy.mjs';
import {autoExclusionDecision} from './lib/selection-gate.mjs';

const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const compact = (code) => code.replace('-', '');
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
  faleno: {label: 'faleno 官方作品頁', template: 'faleno', url: (c) => `https://faleno.jp/top/works/${c.toLowerCase()}/`},
  prestige: {label: 'PRESTIGE 官方作品頁', template: 'prestige', url: (c) => `https://www.prestige-av.com/program/${compact(c).toLowerCase().replace(/^([a-z]+)(\d+)$/u, (_, a, n) => a + n.padStart(5, '0'))}`},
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
};

export const PREFIX_HINTS = {
  DLDSS: 'dahlia',
  MUDR: '無垢',
  FNS: 'faleno',
  ABF: 'prestige',
  HMN: '本中',
  DVMM: 'DEEPS',
  DVDMS: 'DEEPS',
};

const DATE_LABELS = {
  '発売日': ['official_release', '官方發售日'],
  'DVD発売日': ['dvd_release', '日本 DVD 發售日'],
  '配信開始日': ['distribution_start', '官方配信開始日'],
  '配信日': ['distribution_start', '官方配信開始日'],
};
const isoDate = (text) => {
  const m = String(text ?? '').match(/(\d{4})[年/.-](\d{1,2})[月/.-](\d{1,2})/u);
  return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : null;
};
const blank = (text) => !text || /^[-－ー—–\s]*$/u.test(text);

export function resolveStudioKey(id, sourceStudio) {
  const raw = String(sourceStudio ?? '').trim();
  if (raw && STUDIOS[raw]) return raw;
  if (raw && STUDIO_ALIASES[raw] && STUDIOS[STUDIO_ALIASES[raw]]) return STUDIO_ALIASES[raw];
  const prefix = String(id ?? '').split('-')[0].toUpperCase();
  const hinted = PREFIX_HINTS[prefix];
  if (hinted && STUDIOS[hinted]) return hinted;
  return null;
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

async function getHtml(url) {
  for (const attempt of [1, 2, 3]) {
    try {
      const res = await fetch(url, {headers: {'user-agent': UA, 'accept-language': 'ja'}, redirect: 'follow', signal: AbortSignal.timeout(20000)});
      if (res.status === 200) return await res.text();
      if (res.status === 404 || res.status === 403) return null;
    } catch { /* retry */ }
    await new Promise((resolve) => setTimeout(resolve, 800 * attempt));
  }
  return null;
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
    (rows[label] ??= []).push({version: null, text, href: null});
  });
  return {title: $('h1').first().text().trim(), rows, description: $('meta[name="description"]').attr('content') ?? ''};
}

export function parseDeeps($) {
  const rows = {};
  $('th').each((_, th) => {
    const label = $(th).text().replace(/\s+/gu, ' ').trim();
    const text = $(th).next('td').text().replace(/\s+/gu, ' ').trim();
    if (!label) return;
    (rows[label] ??= []).push({version: null, text, href: null});
  });
  const title = ($('h1').first().text() || $('title').first().text().split('|')[0] || '').replace(/\s+/gu, ' ').trim();
  return {title, rows, description: $('meta[name="description"]').attr('content') ?? ''};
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

export function buildFacts({id, studioKey, url, parsed, checkedAt}) {
  const studio = STUDIOS[studioKey];
  const rows = parsed.rows;
  const dates = [];
  for (const [label, [type, zh]] of Object.entries(DATE_LABELS)) {
    for (const item of rows[label] ?? []) {
      const value = isoDate(item.href ?? '') ?? isoDate(item.text);
      if (value && !dates.some((d) => d.type === type && d.value === value)) dates.push({type, label: zh, value, source: 0});
    }
  }
  const runtimes = [];
  for (const item of [...(rows['収録時間'] ?? []), ...(rows['収録時間'] ?? [])]) {
    const minutes = Number(String(item.text).match(/(\d+)\s*分/u)?.[1]);
    if (minutes && !runtimes.some((entry) => entry.minutes === minutes && entry.version === (item.version ?? '官方頁'))) {
      runtimes.push({version: item.version ?? '官方頁', minutes, source: 0});
    }
  }
  const performerLabels = ['女優', '出演女優', '出演'];
  const performers = performerLabels.flatMap((label) => rows[label] ?? []).map((item) => item.text).filter((name) => !blank(name));
  const director = (rows['監督'] ?? []).map((item) => item.text).find((name) => !blank(name)) ?? null;
  const series = (rows['シリーズ'] ?? []).map((item) => item.text).find((name) => !blank(name)) ?? null;
  const catalogCodes = [...(rows['品番'] ?? []), ...(rows['品番/価格'] ?? [])]
    .map((item) => ({version: item.version ?? '官方頁', code: String(item.text).split(/[\/\s]/u)[0]}))
    .filter((item) => item.code);
  const titleJa = blank(parsed.title) ? null : parsed.title;
  const rowStatus = (field, value) => (value ? 'listed' : Object.hasOwn(rows, field) ? 'unlisted' : 'pending');
  const directorStatus = rowStatus('監督', director);
  const seriesStatus = rowStatus('シリーズ', series);
  const facts = fillPending({
    schema_version: 1,
    id,
    checked_at: checkedAt,
    title_ja: titleJa,
    performers_ja: performers,
    dates,
    runtimes,
    director,
    director_status: directorStatus,
    series,
    series_status: seriesStatus,
    catalog_codes: catalogCodes,
    sources: [{label: studio.label, url, checked_at: checkedAt}],
    pending: [],
    fetch_status: 'read',
  });
  return facts;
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
  if (/404 Not Found|ページが見つかりません|このページはお住まいの地域/u.test(html) && !parsed?.title) return false;
  const title = parsed?.title ?? '';
  if (title === '404' || /just a moment|403 forbidden|年齢チェック/iu.test(title)) return false;
  const hasRows = parsed && Object.keys(parsed.rows ?? {}).length > 0;
  const hasFacts = Boolean(parsed && ((parsed.rows['発売日'] ?? []).length || (parsed.rows['収録時間'] ?? []).length || (parsed.rows['監督'] ?? []).length));
  return hasRows && (hasFacts || Boolean(title));
};

export function parseOfficialPage(studio, html) {
  const $ = cheerio.load(html);
  if (studio.template === 'dahlia') return parseDahlia($);
  if (studio.template === 'deeps') return parseDeeps($);
  if (studio.template === 'eight') return parseEight($);
  // faleno/prestige and other blocked templates: best-effort eight/dahlia-like scan
  const eight = parseEight($);
  if (Object.keys(eight.rows).length) return eight;
  const deeps = parseDeeps($);
  if (Object.keys(deeps.rows).length) return deeps;
  return {title: $('h1').first().text().trim() || $('title').first().text().trim(), rows: {}, description: $('meta[name="description"]').attr('content') ?? ''};
}

async function main() {
  const args = process.argv.slice(2);
  const write = args.includes('--write');
  const checkedAt = args.find((a) => a.startsWith('--date='))?.slice(7) ?? new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
  const fileArg = args.find((a) => a.startsWith('--ids-file='))?.slice(11);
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
    const studioKey = resolveStudioKey(id, source.studio);
    const studio = studioKey ? STUDIOS[studioKey] : null;
    if (!studio) { report.push({id, status: 'skipped', reason: `no reachable official site mapped for studio "${source.studio || ''}"`}); continue; }
    const url = studio.url(id);
    const html = await getHtml(url);
    const existingPath = `data/official-facts/${id}.json`;
    let existing = null;
    try { existing = JSON.parse(await readFile(existingPath, 'utf8')); } catch { /* none */ }
    if (!html) {
      const reason = `official page not fetchable: ${url}`;
      if (existing?.fetch_status === 'read' || (existing && existing.fetch_status !== 'unreadable' && (existing.dates?.length || existing.runtimes?.length))) {
        report.push({id, status: 'kept-existing', reason});
        continue;
      }
      const facts = unreadableFacts({id, url, label: studio.label, checkedAt, reason});
      validateOfficialFacts(facts, id);
      if (write) await writeFile(existingPath, `${JSON.stringify(facts, null, 2)}\n`);
      report.push({id, status: write ? 'written-unreadable' : 'unreadable', reason});
      continue;
    }
    const parsed = parseOfficialPage(studio, html);
    if (!looksLikeWorkPage(html, parsed)) {
      const reason = `official page did not expose work fields: ${url}`;
      if (existing?.fetch_status === 'read' || (existing && (existing.dates?.length || existing.runtimes?.length))) {
        report.push({id, status: 'kept-existing', reason});
        continue;
      }
      const facts = unreadableFacts({id, url, label: studio.label, checkedAt, reason});
      validateOfficialFacts(facts, id);
      if (write) await writeFile(existingPath, `${JSON.stringify(facts, null, 2)}\n`);
      report.push({id, status: write ? 'written-unreadable' : 'unreadable', reason});
      continue;
    }
    const facts = buildFacts({id, studioKey, url, parsed, checkedAt});
    const codeOk = facts.catalog_codes.length === 0 || facts.catalog_codes.some((c) => c.code.replace(/-/g, '').toUpperCase().includes(compact(id).toUpperCase()) || compact(id).toUpperCase().includes(c.code.replace(/-/g, '').toUpperCase()));
    if (!codeOk) {
      report.push({id, status: 'skipped', reason: `official catalog code mismatch: ${facts.catalog_codes.map((c) => c.code).join(',')}`});
      continue;
    }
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
    if (write) await writeFile(existingPath, `${JSON.stringify(facts, null, 2)}\n`);
    report.push({id, status: write ? 'written' : 'ok', checks, pending: facts.pending, title_ja: facts.title_ja, fetch_status: facts.fetch_status});
  }
  console.log(JSON.stringify(report, null, 2));
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) await main();
