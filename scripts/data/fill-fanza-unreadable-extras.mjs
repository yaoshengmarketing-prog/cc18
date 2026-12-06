#!/usr/bin/env node
// Fill official-facts-extra for the FANZA-unreadable gap list using Taiwan-IP
// official pipelines only (FANZA GraphQL, studio sites). Never writes official-facts.
// Does not open a paid Japan IP. Existing extra fields are kept.
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, isAbsolute, join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import * as cheerio from 'cheerio';
import {minorTerms, protectedWork, today, validateSupplement, workFields} from './data-completeness-model.mjs';
import {STUDENT_AGE_REVIEW_WORKS, hyphenateCatalogCode, workPath} from './import-work-answers.mjs';
import {fanzaCids, isKnownDifferentFanzaProduct} from '../editorial/lib/fanza-cid-candidates.mjs';
import {
  STUDIOS, getHtml, parseOfficialPage, resolveStudioKey,
} from '../editorial/fetch-official-facts.mjs';

const arg = (name, fallback = null) => {
  const hit = process.argv.find((item) => item.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};

const FIELD_LABELS = {
  '官方簡介': 'synopsis',
  '官方標籤': 'tags',
  '封面來源': 'cover',
  'FANZA 商品頁與核對日': 'fanza_page',
  '配信開始日': 'distribution_start',
  'DVD 片長': 'dvd_runtime',
  '配信片長': 'streaming_runtime',
  '版本日期／片長': 'editions',
  'DVD 品番': 'dvd_code',
  'FANZA 品番': 'fanza_code',
  '廠牌': 'label',
};

const EXTRA_PREFIXES = {
  agav: ['tk'],
  bijn: ['tk'],
  bokd: ['tk'],
  jjda: ['tk'],
};

const FANZA_ENDPOINT = 'https://api.video.dmm.co.jp/graphql';
const FANZA_QUERY = 'query($id:ID!){ppvContent(id:$id){id makerContentId title makerReleasedAt deliveryStartDate duration maker{name} genres{name} description label{name} packageImage{largeUrl mediumUrl}}}';
const GENERIC_COVER = /logo_image|site_design|\/logo|favicon|ogp_default|noimage/i;
const GENERIC_SYNOPSIS = /のページ$|公式サイト$|AVメーカー|公式ホームページ/;

const japanDate = (iso) => {
  if (!iso) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const stamp = Date.parse(iso);
  if (!Number.isFinite(stamp)) return null;
  return new Date(stamp + 9 * 3600e3).toISOString().slice(0, 10);
};

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const readOptional = (path) => existsSync(path) ? readJson(path) : null;
const hasField = (facts, field) => Array.isArray(facts?.[field]) && facts[field].length > 0;
const productUrl = (cid) => `https://video.dmm.co.jp/av/content/?id=${encodeURIComponent(cid)}`;

export function parseGapList(text) {
  const works = [];
  for (const line of String(text).split(/\r?\n/)) {
    if (!line || line.startsWith('#')) continue;
    const [id, fields] = line.split('\t');
    if (!id || !fields) continue;
    works.push({
      id: id.trim().toUpperCase(),
      labels: fields.split('、').map((item) => item.trim()).filter(Boolean),
      fields: fields.split('、').map((item) => FIELD_LABELS[item.trim()]).filter(Boolean),
    });
  }
  return works;
}

export function cidCandidates(id, official = {}) {
  const fromVideo = [];
  const fromCatalog = [];
  const otherKnown = [];
  const push = (bucket, value) => {
    const cid = String(value ?? '').trim().toLowerCase();
    if (cid && /^[a-z0-9_]+$/.test(cid)) bucket.push(cid);
  };
  for (const source of official.sources ?? []) {
    const url = String(source.url ?? '');
    try {
      const cid = new URL(url).searchParams.get('id');
      if (cid) push(/video\.dmm\.co\.jp/.test(url) ? fromVideo : otherKnown, cid);
    } catch { /* ignore */ }
    const mono = url.match(/cid=([a-z0-9_]+)/i);
    if (mono) push(otherKnown, mono[1]);
  }
  for (const row of official.catalog_codes ?? []) {
    const code = String(row.code ?? '').trim();
    push(/FANZA 品番|配信/.test(row.version ?? '') ? fromCatalog : otherKnown, code);
  }
  const [label, number] = id.toLowerCase().split('-');
  const extras = (EXTRA_PREFIXES[label] ?? []).flatMap((prefix) => {
    const numbers = [number, number.padStart(5, '0')];
    return numbers.map((value) => `${prefix}${label}${value}`);
  });
  return [...new Set([...fromVideo, ...fromCatalog, ...fanzaCids(id), ...extras, ...otherKnown])]
    .filter((cid) => cid && !isKnownDifferentFanzaProduct(id, cid));
}

function entry(value, sourceUrl, verifiedAt, extra = {}) {
  const item = {value, source_url: sourceUrl, verified_at: verifiedAt, source_grade: 'A'};
  if (extra.source_product_url) item.source_product_url = extra.source_product_url;
  if (extra.note) item.note = extra.note;
  return item;
}

export function mapGraphqlItem(_id, item, verifiedAt) {
  const cid = item.id;
  const url = FANZA_ENDPOINT;
  const page = productUrl(cid);
  const facts = {};
  const put = (field, value, note) => {
    if (value == null || value === '' || (Array.isArray(value) && !value.length)) return;
    facts[field] = [entry(value, url, verifiedAt, {source_product_url: page, note})];
  };
  const tags = (item.genres ?? []).map((row) => row.name).filter(Boolean);
  const duration = Number(item.duration) > 0 ? Math.round(item.duration / 60) : null;
  const delivery = japanDate(item.deliveryStartDate);
  const release = japanDate(item.makerReleasedAt);
  put('label', item.label?.name);
  put('maker', item.maker?.name);
  put('tags', tags);
  put('synopsis', String(item.description ?? '').trim());
  put('cover', item.packageImage?.largeUrl || item.packageImage?.mediumUrl);
  put('fanza_page', page);
  put('fanza_code', cid);
  put('distribution_start', delivery);
  put('streaming_runtime', duration);
  put('official_release', release);
  if (delivery || duration != null) {
    put('editions', {
      edition: 'streaming',
      ...(delivery ? {date: delivery} : {}),
      ...(duration != null ? {minutes: duration} : {}),
    });
  }
  return facts;
}

function runtimeKind(row, official) {
  const version = String(row.version ?? '');
  if (/配信/.test(version)) return 'streaming';
  if (/DVD|ブルーレイ|藍光|blu/i.test(version)) return 'dvd';
  if (version === '官方頁') {
    const source = official.sources?.[row.source];
    if (source && /mono\/dvd|DVD 商品頁/.test(`${source.label} ${source.url}`)) return 'dvd';
    if ((official.runtimes ?? []).some((item) => /配信/.test(item.version))) return 'dvd';
  }
  return '';
}

export function mapOfficialFacts(official) {
  if (!official) return {};
  const facts = {};
  const put = (field, value, source, fallbackDate) => {
    if (value == null || value === '' || (Array.isArray(value) && !value.length)) return;
    if (!source?.url || /查無|未能讀取對應商品|GraphQL（未能/.test(source.label ?? '')) return;
    if (/候補|候選（查無/.test(source.label ?? '')) return;
    facts[field] ??= [];
    if (facts[field].length) return;
    facts[field] = [entry(value, source.url, source.checked_at || official.checked_at || fallbackDate, {
      note: source.label,
    })];
  };
  const sourceOf = (index) => official.sources?.[index] ?? official.sources?.[0];
  for (const row of official.dates ?? []) {
    if (row.type === 'distribution_start') put('distribution_start', row.value, sourceOf(row.source));
    if (row.type === 'official_release') put('official_release', row.value, sourceOf(row.source));
  }
  const editions = [];
  let editionSource = null;
  for (const row of official.runtimes ?? []) {
    const kind = runtimeKind(row, official);
    if (kind === 'streaming') put('streaming_runtime', row.minutes, sourceOf(row.source));
    if (kind === 'dvd') put('dvd_runtime', row.minutes, sourceOf(row.source));
    if (kind) {
      const dateType = kind === 'streaming' ? 'distribution_start' : 'official_release';
      const date = (official.dates ?? []).find((item) => item.type === dateType)?.value;
      editions.push({edition: kind === 'dvd' ? 'dvd' : 'streaming', ...(date ? {date} : {}), minutes: row.minutes});
      editionSource = editionSource || sourceOf(row.source);
    }
  }
  if (editions.length) put('editions', editions.length === 1 ? editions[0] : editions, editionSource);
  for (const row of official.catalog_codes ?? []) {
    const code = String(row.code ?? '');
    const version = String(row.version ?? '');
    const src = official.sources?.find((item) => /FANZA|MGS|官方/.test(item.label)) || official.sources?.[0];
    if (/FANZA 品番|FANZA CID|配信版/.test(version) && !code.includes('-')) put('fanza_code', code, src);
    else if (/DVD/.test(version)) put('dvd_code', hyphenateCatalogCode(code), src);
    else if (version === '官方頁') {
      if (!code.includes('-') && /^[a-z0-9_]+$/i.test(code) && official.sources?.some((item) => /配信/.test(item.label))) {
        put('dvd_code', hyphenateCatalogCode(official.id), src);
      } else if (code.includes('-') || hyphenateCatalogCode(code) === official.id) {
        put('dvd_code', hyphenateCatalogCode(code), src);
      }
    }
  }
  if (facts.dvd_runtime && !facts.dvd_code) {
    const runtime = (official.runtimes ?? []).find((row) => runtimeKind(row, official) === 'dvd');
    put('dvd_code', official.id, official.sources?.[runtime?.source] ?? official.sources?.[0]);
  }
  for (const source of official.sources ?? []) {
    if (/FANZA 商品頁|FANZA 配信版商品頁|FANZA DVD/.test(source.label) && /dmm\.co\.jp|fanza\.jp/.test(source.url) && !/查無/.test(source.label)) {
      put('fanza_page', source.url, source);
      break;
    }
  }
  return facts;
}

function isGenericCover(url) {
  return !url || GENERIC_COVER.test(url);
}

function extractStudioExtras(id, parsed, url, html, verifiedAt) {
  const facts = {};
  const put = (field, value) => {
    if (value == null || value === '' || (Array.isArray(value) && !value.length)) return;
    facts[field] = [entry(value, url, verifiedAt)];
  };
  const rows = parsed?.rows ?? {};
  const textOf = (...labels) => {
    for (const label of labels) {
      const items = rows[label] ?? rows[label.replace(/\s+/g, '')];
      const text = items?.map((item) => item.text).filter(Boolean).join('、');
      if (text) return text;
    }
    return '';
  };
  put('label', textOf('レーベル', 'レーベル名', 'Label'));
  const minutes = textOf('収録時間', '収録分数', 'DVD収録時間');
  const parsedMinutes = minutes.match(/(\d+)\s*分/) ? Number(minutes.match(/(\d+)\s*分/)[1]) : null;
  const hasDvdDate = Boolean(textOf('DVD発売日', '発売日'));
  if (parsedMinutes != null && (textOf('DVD収録時間') || hasDvdDate)) put('dvd_runtime', parsedMinutes);
  const code = textOf('品番', 'DVD品番');
  if (code) put('dvd_code', hyphenateCatalogCode(code.split(/[／/,、]/)[0]));
  else if (hasDvdDate) put('dvd_code', id);
  const comment = String(parsed?.description ?? '').trim();
  if (comment && comment.length >= 40 && !GENERIC_SYNOPSIS.test(comment)) put('synopsis', comment);
  const $ = html ? cheerio.load(html) : null;
  if ($) {
    const body = $('.p-workPage__comment, .p-workPage__txt, .p-work__comment, .c-comment, [class*="comment"]').first().text().replace(/\s+/g, ' ').trim();
    if (body.length >= 40) put('synopsis', body);
    const images = [];
    $('img').each((_, el) => {
      const src = $(el).attr('src') || $(el).attr('data-src') || '';
      if (src && !isGenericCover(src) && /cdn\.|pics|package|jacket|works|product|image/.test(src)) images.push(src);
    });
    if (images[0]) put('cover', images[0].startsWith('http') ? images[0] : new URL(images[0], url).toString());
  }
  return facts;
}

let nextGraphql = 0;
async function fetchGraphql(cid) {
  for (let retry = 0; retry <= 2; retry += 1) {
    await delay(Math.max(0, nextGraphql - Date.now()));
    nextGraphql = Date.now() + 1050;
    try {
      const response = await fetch(FANZA_ENDPOINT, {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(12000),
        headers: {'content-type': 'application/json', origin: 'https://video.dmm.co.jp', referer: 'https://video.dmm.co.jp/av/'},
        body: JSON.stringify({query: FANZA_QUERY, variables: {id: cid}}),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const body = await response.json();
      if (body.errors?.length) throw new Error(body.errors.map((item) => item.message).join(', '));
      return {item: body.data?.ppvContent ?? null};
    } catch (error) {
      if (retry === 2) return {error: error.message};
    }
  }
}


export function mergeEditionValue(left, right) {
  const list = [];
  const add = (value) => {
    for (const row of (Array.isArray(value) ? value : [value])) {
      if (!row || !row.edition) continue;
      const index = list.findIndex((item) => item.edition === row.edition);
      if (index < 0) list.push({...row});
      else list[index] = {...list[index], ...row};
    }
  };
  add(left);
  add(right);
  return list.length <= 1 ? (list[0] ?? left ?? right) : list;
}

export function mergeNewFields(existing, incoming) {
  const facts = structuredClone(existing ?? {});
  const added = [];
  for (const [field, entries] of Object.entries(incoming)) {
    if (!Object.hasOwn(workFields, field)) continue;
    if (hasField(facts, field)) continue;
    if (!entries?.length) continue;
    facts[field] = entries;
    added.push(field);
  }
  return {facts, added};
}

function loadGapWorks(listPath) {
  return parseGapList(readFileSync(listPath, 'utf8'));
}


function studioKeyFor(id, official = {}) {
  const hinted = resolveStudioKey(id);
  if (hinted) return hinted;
  for (const source of official.sources ?? []) {
    if (!source.url) continue;
    let host = '';
    try { host = new URL(source.url).hostname.replace(/^www\./, ''); } catch { continue; }
    for (const [key, studio] of Object.entries(STUDIOS)) {
      const sample = typeof studio.url === 'function' ? studio.url(id) : studio.url;
      try {
        const studioHost = new URL(sample).hostname.replace(/^www\./, '');
        if (host === studioHost) return key;
      } catch { /* ignore */ }
    }
  }
  return null;
}

export async function fillOne(root, work, {verifiedAt, dryRun = false} = {}) {
  const id = work.id;
  const report = {id, added: [], skipped: '', marked: [], missing: [...work.labels], reasons: [], graphql: '', studio: ''};
  if (protectedWork(id)) {
    report.skipped = 'protected';
    report.reasons.push('保護番號，不寫入');
    return report;
  }
  const official = readOptional(join(root, 'data/official-facts', `${id}.json`)) ?? {};
  const extraPath = workPath(root, id);
  const existing = readOptional(extraPath) ?? {schema_version: 1, id, facts: {}};
  const incoming = {};
  const take = (facts) => {
    for (const [field, entries] of Object.entries(facts)) {
      if (field === 'editions' && incoming.editions) {
        incoming.editions = [entry(
          mergeEditionValue(incoming.editions[0].value, entries[0].value),
          incoming.editions[0].source_url,
          incoming.editions[0].verified_at,
          {source_product_url: incoming.editions[0].source_product_url, note: incoming.editions[0].note},
        )];
        continue;
      }
      if (!incoming[field]) incoming[field] = entries;
    }
  };

  let graphqlError = '';
  let graphqlHit = null;
  const cids = cidCandidates(id, official);
  for (const cid of cids) {
    const {item, error} = await fetchGraphql(cid);
    if (error) {
      const fatal = /HTTP 429|HTTP 5\d\d|timeout|network/i.test(error);
      report.reasons.push(`FANZA API 請求失敗（${cid}：${error}）`);
      if (fatal) {
        graphqlError = error;
        break;
      }
      continue;
    }
    if (!item) continue;
    if (isKnownDifferentFanzaProduct(id, item.id)) continue;
    const makerId = String(item.makerContentId ?? '').toUpperCase();
    if (makerId && makerId !== id) continue;
    graphqlHit = item;
    report.graphql = item.id;
    take(mapGraphqlItem(id, item, verifiedAt));
    break;
  }
  if (!graphqlHit && !graphqlError) report.reasons.push('FANZA GraphQL 以既有 CID 候選對不到商品');

  const studioKey = studioKeyFor(id, official);
  const studio = studioKey ? STUDIOS[studioKey] : null;
  if (studio?.geoBlockedFromTw) {
    report.studio = `geo-blocked:${studioKey}`;
    report.reasons.push(`${studio.label} 台灣 IP 地區限制`);
  } else if (studio) {
    const url = official.sources?.find((item) => item.url && studio.label && item.label === studio.label && !/未能讀取/.test(item.label))?.url
      || studio.url(id);
    const fetched = await getHtml(url, {studio, timeoutMs: 20000});
    report.studio = `${fetched.status}:${fetched.finalUrl}`;
    if (fetched.status === 403) report.reasons.push(`${studio.label} 台灣 IP 被擋（HTTP 403）`);
    else if (fetched.status === 404) report.reasons.push(`${studio.label} 找不到頁（HTTP 404）`);
    else if (!fetched.html) report.reasons.push(`${studio.label} 無法讀取`);
    else {
      const parsed = parseOfficialPage(studio, fetched.html);
      take(extractStudioExtras(id, parsed, fetched.finalUrl || url, fetched.html, verifiedAt));
    }
  } else if (/^HEYZO-\d+$/i.test(id)) {
    const number = id.split('-')[1].replace(/^0+/, '');
    const url = `https://www.heyzo.com/movie/${number}`;
    const fetched = await getHtml(url, {timeoutMs: 20000});
    report.studio = `${fetched.status}:${fetched.finalUrl || url}`;
    if (!fetched.html) report.reasons.push(`HEYZO 官網台灣 IP 打不開（HTTP ${fetched.status || 'n/a'}）`);
    else take(extractStudioExtras(id, parseOfficialPage(null, fetched.html), fetched.finalUrl || url, fetched.html, verifiedAt));
  }

  take(mapOfficialFacts(official));

  const textBlob = [
    incoming.synopsis?.[0]?.value,
    ...(incoming.tags?.[0]?.value ?? []),
  ].join(' ');
  if (minorTerms.test(textBlob) || STUDENT_AGE_REVIEW_WORKS.has(id)) {
    report.marked.push('學生或年齡相關，已標記、仍寫入官方資料');
  }

  const merged = mergeNewFields(existing.facts, incoming);
  const record = {schema_version: 1, id, facts: merged.facts};
  if (merged.added.length) {
    const errors = validateSupplement(record, id, workFields);
    if (errors.length) throw new Error(`${id} failed validation: ${errors.join(', ')}`);
    if (!dryRun) {
      mkdirSync(dirname(extraPath), {recursive: true});
      writeFileSync(extraPath, `${JSON.stringify(record, null, 2)}\n`);
    }
  }
  report.added = merged.added;
  const have = new Set(Object.keys(record.facts));
  report.missing = work.labels.filter((label) => !have.has(FIELD_LABELS[label]));
  if (!report.missing.length) report.reasons = report.reasons.filter((item) => !/對不到商品|無法讀取|地區限制/.test(item));
  return report;
}

const isMain = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;
if (isMain) {
  const root = resolve(arg('root', process.cwd()));
  const listPath = arg('list');
  if (!listPath) {
    console.error('用法: node scripts/data/fill-fanza-unreadable-extras.mjs --list=<gap.txt> [--root=.] [--dry-run]');
    process.exit(2);
  }
  const dryRun = process.argv.includes('--dry-run');
  const verifiedAt = arg('verified-at', today());
  const works = loadGapWorks(isAbsolute(listPath) ? listPath : join(root, listPath))
    .filter((work) => !arg('ids') || arg('ids').split(',').map((item) => item.trim().toUpperCase()).includes(work.id));
  const reports = [];
  for (const work of works) {
    const report = await fillOne(root, work, {verifiedAt, dryRun});
    reports.push(report);
    console.log(report.id, report.skipped || `added=${report.added.join(',') || '(none)'} missing=${report.missing.join(',') || '(none)'}`);
  }
  const out = arg('out', join(root, 'reports/data/fanza-unreadable-fill.json'));
  mkdirSync(dirname(out), {recursive: true});
  writeFileSync(out, `${JSON.stringify({verifiedAt, dryRun, reports}, null, 2)}\n`);
}
