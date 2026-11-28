#!/usr/bin/env node
// Fetch official-site facts for published works and write data/official-facts/<ID>.json.
//   node scripts/editorial/fetch-official-facts.mjs SNOS-470 MIDA-866 [--write] [--date=YYYY-MM-DD]
// Only studio official sites listed in STUDIOS are used. Sources that cannot be
// fetched are reported and skipped; nothing is guessed. Source-record dates are never touched.
import {readFile, writeFile} from 'node:fs/promises';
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
};

const DATE_LABELS = {
  '発売日': ['official_release', '官方發售日'],
  'DVD発売日': ['dvd_release', '日本 DVD 發售日'],
  '配信開始日': ['distribution_start', '官方配信開始日'],
  '配信日': ['distribution_start', '官方配信開始日'],
};
const isoDate = (text) => {
  const m = text.match(/(\d{4})[年/.-](\d{1,2})[月/.-](\d{1,2})/u);
  return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : null;
};
const blank = (text) => !text || /^[-－ー—–\s]*$/u.test(text);

async function getHtml(url) {
  for (const attempt of [1, 2, 3]) {
    try {
      const res = await fetch(url, {headers: {'user-agent': UA, 'accept-language': 'ja'}, redirect: 'follow', signal: AbortSignal.timeout(20000)});
      if (res.status === 200) return await res.text();
      if (res.status === 404) return null;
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
    // Some studio pages (e.g. OPPAI シリーズ row) put the .item beside an empty .td instead of inside it.
    $(row).find('.item').each((__, item) => {
      const version = $(item).find('.c-tag02').first().text().trim() || null;
      const text = ($(item).find('a.c-tag').first().text() || $(item).find('p').first().clone().children().remove().end().text()).trim();
      items.push({version, text, href: $(item).find('a').attr('href') ?? null});
    });
    out.rows[label] = items;
  });
  out.description = $('meta[name="description"]').attr('content') ?? '';
  return out;
}
function parseDahlia($) {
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
  for (const item of rows['収録時間'] ?? []) {
    const minutes = Number(item.text.match(/(\d+)\s*分/u)?.[1]);
    if (minutes) runtimes.push({version: item.version ?? '官方頁', minutes, source: 0});
  }
  const performers = (rows['女優'] ?? rows['出演女優'] ?? []).map((item) => item.text).filter((name) => !blank(name));
  const director = (rows['監督'] ?? []).map((item) => item.text).find((name) => !blank(name)) ?? null;
  const series = (rows['シリーズ'] ?? []).map((item) => item.text).find((name) => !blank(name)) ?? null;
  const catalogCodes = (rows['品番'] ?? []).map((item) => ({version: item.version ?? '官方頁', code: item.text})).filter((item) => item.code);
  const titleJa = blank(parsed.title) ? null : parsed.title;
  const rowStatus = (field, value) => (value ? 'listed' : Object.hasOwn(rows, field) ? 'unlisted' : 'pending');
  const directorStatus = rowStatus('監督', director);
  const seriesStatus = rowStatus('シリーズ', series);
  const facts = {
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
  };
  const empties = {title_ja: !titleJa, performers_ja: performers.length === 0, dates: dates.length === 0, runtimes: runtimes.length === 0, director: directorStatus === 'pending', series: seriesStatus === 'pending'};
  facts.pending = Object.entries(empties).filter(([, empty]) => empty).map(([field]) => field);
  return facts;
}

async function main() {
  const args = process.argv.slice(2);
  const write = args.includes('--write');
  const checkedAt = args.find((a) => a.startsWith('--date='))?.slice(7) ?? new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
  const ids = args.filter((a) => !a.startsWith('--'));
  const report = [];
  for (const id of ids) {
    const source = JSON.parse(await readFile(`data/source-records/${id}.json`, 'utf8'));
    const studioKey = source.studio;
    const studio = STUDIOS[studioKey];
    if (!studio) { report.push({id, status: 'skipped', reason: `no reachable official site mapped for studio "${studioKey}"`}); continue; }
    const url = studio.url(id);
    const html = await getHtml(url);
    if (!html) { report.push({id, status: 'skipped', reason: `official page not fetchable: ${url}`}); continue; }
    const $ = cheerio.load(html);
    const parsed = studio.template === 'dahlia' ? parseDahlia($) : parseEight($);
    const facts = buildFacts({id, studioKey, url, parsed, checkedAt});
    const codeOk = facts.catalog_codes.length === 0 || facts.catalog_codes.some((c) => c.code.replace(/-/g, '').toUpperCase() === compact(id).toUpperCase());
    if (!codeOk) { report.push({id, status: 'skipped', reason: `official catalog code mismatch: ${facts.catalog_codes.map((c) => c.code).join(',')}`}); continue; }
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
    if (write) await writeFile(`data/official-facts/${id}.json`, `${JSON.stringify(facts, null, 2)}\n`);
    report.push({id, status: write ? 'written' : 'ok', checks, pending: facts.pending, title_ja: facts.title_ja});
  }
  console.log(JSON.stringify(report, null, 2));
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
