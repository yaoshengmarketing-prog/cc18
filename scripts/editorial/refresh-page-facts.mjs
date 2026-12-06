#!/usr/bin/env node
// 寫稿前刷新（每小時新稿與 OldFix 共用）：台灣 IP 讀片商官網 + FANZA GraphQL，寫 official-facts／official-listings，並掃描本站同女優作品。
// 缺必要欄（官方日期與片長都拿不到）且額度檔顯示剩餘 >= US$0.30 時，只把番號寫入 needs-japan-ip.txt，不自行開啟付費日本 IP。
// 新稿尚無 content/reviews/<ID>.md 時，改用 source-records 的演員名與片商資料，不中止。
import {readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, appendFileSync} from 'node:fs';
import {join, dirname, isAbsolute, relative, resolve, sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {fileURLToPath} from 'node:url';
import {mergePerformerNames} from '../../src/lib/official-facts-policy.mjs';
import {fanzaCids, isKnownDifferentFanzaProduct} from './lib/fanza-cid-candidates.mjs';
import {createOrReadOfficialFacts} from './lib/retain-official-facts.mjs';

const arg = (k, d = null) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const WT = arg('worktree');
const ID = (arg('id') || '').toUpperCase();
const ROOT = arg('root', dirname(fileURLToPath(import.meta.url)));
const OUT = arg('out', '');
if (!WT || !/^[A-Z0-9]+(?:-[A-Z0-9]+)+$/u.test(ID)) {
  console.error('usage: node refresh-page-facts.mjs --worktree=<repo> --id=<ID> [--root=<oldfix>] [--out=<brief.json>]');
  process.exit(2);
}
const retainedDirectories = ['official-facts', 'official-facts-extra', 'performer-profiles-extra', 'corrections'];
if (OUT && retainedDirectories.some((directory) => {
  const path = relative(resolve(WT, 'data', directory), resolve(OUT));
  return path !== '..' && !path.startsWith(`..${sep}`) && !isAbsolute(path);
})) {
  console.error('--out must use a separate path from retained facts, profiles and corrections');
  process.exit(2);
}

const taipeiDate = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
const japanDate = (iso) => iso ? new Date(Date.parse(iso) + 9 * 3600e3).toISOString().slice(0, 10) : null;
const checkedAt = taipeiDate();
const JUNK = /unable-to-calculate|n\/a|^[-－ー—–\s]*$/iu;
const cleanText = (s) => String(s ?? '').replace(/\s+/gu, ' ').trim();
const isJunk = (s) => !cleanText(s) || JUNK.test(cleanText(s));
const STUDIO_X = /(?:MOODYZ_official|s1_official|S1_official|ideapocket_av|attackers_av|madonna_av|oppai_official|wanz_official|premium_av|dasdas_jp|honnaka_jp|muku_official|fitch_av|kawaii_official|bibian_av|sodcreate|naturalhigh_av)/i;

const stripAffi = (url) => {
  try {
    const u = new URL(url);
    u.searchParams.delete('affiliate');
    u.searchParams.delete('af_id');
    u.searchParams.delete('media');
    u.searchParams.delete('dive');
    let path = u.pathname.replace(/\/[A-Za-z0-9_-]*affi-\d+\/?$/iu, '/');
    if (!path.endsWith('/') && /\/cid=[^/]+$/u.test(path) === false) path = path;
    u.pathname = path;
    return u.toString();
  } catch {
    return String(url).replace(/\/[A-Za-z0-9_-]*affi-\d+\/?$/iu, '/');
  }
};

const upsertSource = (sources, label, url) => {
  const i = sources.findIndex((s) => s.url === url || s.label === label);
  if (i >= 0) {
    sources[i] = {label, url, checked_at: checkedAt};
    return i;
  }
  sources.push({label, url, checked_at: checkedAt});
  return sources.length - 1;
};

const addUnique = (list, item, keyFn) => {
  if (!list.some((x) => keyFn(x, item))) list.push(item);
};

const fillPending = (facts) => {
  const empties = {
    title_ja: !facts.title_ja,
    performers_ja: facts.performers_ja.length === 0 && facts.performers_status !== 'unlisted',
    dates: facts.dates.length === 0,
    runtimes: facts.runtimes.length === 0,
    director: facts.director_status === 'pending',
    series: facts.series_status === 'pending',
  };
  facts.pending = Object.entries(empties).filter(([, empty]) => empty).map(([k]) => k);
  return facts;
};

function actressNamesFromReview(md) {
  const m = md.match(/^actress:\r?\n((?:[ \t]*-[ \t].*\r?\n?)*)/m);
  if (!m) return [];
  return [...m[1].matchAll(/^[ \t]*-[ \t](.+)$/gm)].map((x) => x[1].trim()).filter(Boolean);
}

function scanSameActress(wt, id, extraJa = []) {
  const reviewPath = join(wt, 'content', 'reviews', `${id}.md`);
  const names = new Set(existsSync(reviewPath) ? actressNamesFromReview(readFileSync(reviewPath, 'utf8')) : []);
  for (const n of extraJa) if (!isJunk(n)) names.add(n);
  const locPath = join(wt, 'data', 'localization', 'performers-zh-tw.json');
  if (existsSync(locPath) && names.size) {
    try {
      const loc = JSON.parse(readFileSync(locPath, 'utf8'));
      const entries = Array.isArray(loc) ? loc : (loc.performers || loc.items || Object.entries(loc).map(([k, v]) => ({ja: k, zh: v})));
      for (const row of entries) {
        const ja = cleanText(row.ja || row.jaName || row.name_ja || (typeof row === 'string' ? '' : ''));
        const zh = cleanText(row.zh || row.zhTw || row.name_zh || (typeof row === 'string' ? row : ''));
        if (names.has(ja) && zh) names.add(zh);
        if (names.has(zh) && ja) names.add(ja);
      }
      if (loc && !Array.isArray(loc) && !loc.performers && !loc.items && typeof loc === 'object') {
        for (const [k, v] of Object.entries(loc)) {
          if (typeof v === 'string') {
            if (names.has(k)) names.add(v);
            if (names.has(v)) names.add(k);
          }
        }
      }
    } catch { /* ignore map errors */ }
  }
  const out = [];
  if (!names.size) return out;
  const dir = join(wt, 'content', 'reviews');
  for (const file of readdirSync(dir)) {
    if (!file.endsWith('.md')) continue;
    const other = file.slice(0, -3);
    if (other === id) continue;
    const md = readFileSync(join(dir, file), 'utf8');
    if (!/^status:\s*published\s*$/m.test(md)) continue;
    const acts = actressNamesFromReview(md);
    if (!acts.some((a) => names.has(a))) continue;
    const title = (md.match(/^title:\s*(.*)$/m) || [, ''])[1].replace(/^["']|["']$/g, '');
    out.push({id: other, title, path: `/works/${other.toLowerCase()}/`});
  }
  out.sort((a, b) => a.id.localeCompare(b.id));
  return out;
}

function extractLabel(rows) {
  for (const key of ['レーベル', 'レーベル名', 'Label', 'label']) {
    const item = (rows[key] || []).find((x) => !isJunk(x.text));
    if (item) return cleanText(item.text);
  }
  return null;
}

function extractActressHref(rows, pageUrl) {
  for (const key of ['女優', '出演女優', '出演', '出演者']) {
    for (const item of rows[key] || []) {
      if (item.href && /actress/i.test(item.href)) {
        try { return new URL(item.href, pageUrl).toString(); } catch { return item.href; }
      }
    }
  }
  return null;
}

function extractPurchaseLinks(html, pageUrl) {
  const links = [];
  const re = /https?:\/\/(?:www\.)?(?:dmm\.co\.jp|video\.dmm\.co\.jp|fanza\.jp)[^"'\\\s]*/gi;
  const seen = new Set();
  for (const raw of html.match(re) || []) {
    const url = stripAffi(raw.replace(/&amp;/g, '&'));
    if (seen.has(url)) continue;
    seen.add(url);
    if (/\/list\//i.test(url) || /[?&]maker=/i.test(url)) continue;
    const digital = /\/av\/content\/\?id=|\/digital\/videoa\/-\/detail\//i.test(url);
    const dvd = /\/mono\/dvd\/-\/detail\//i.test(url);
    if (!digital && !dvd) continue;
    links.push({
      label: digital ? 'FANZA 配信版商品頁' : 'FANZA DVD 商品頁',
      url,
      listed_on: pageUrl,
      kind: digital ? 'fanza_digital' : 'fanza_dvd',
    });
  }
  return links;
}

function personalX(html, studioHtml = '') {
  const grab = (s) => [...new Set((s.match(/https?:\/\/(?:x\.com|twitter\.com)\/[A-Za-z0-9_]+/gi) || []).map((u) => u.replace('twitter.com', 'x.com')))];
  const onPage = grab(html);
  const onStudio = new Set(grab(studioHtml));
  return onPage.filter((u) => !STUDIO_X.test(u) && !onStudio.has(u) && !/\/(?:share|intent|search|i\/|home)/i.test(u));
}

async function fetchFanzaGraphql(id, catalogCodeMatchesWork) {
  const query = 'query($id:ID!){ppvContent(id:$id){id title makerReleasedAt deliveryStartDate duration actresses{name} maker{name} series{name} directors{name} genres{name} description label{name}}}';
  for (const cid of fanzaCids(id)) {
    try {
      const response = await fetch('https://api.video.dmm.co.jp/graphql', {
        method: 'POST',
        headers: {'content-type': 'application/json', origin: 'https://video.dmm.co.jp', referer: 'https://video.dmm.co.jp/av/'},
        body: JSON.stringify({query, variables: {id: cid}}),
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) continue;
      const item = (await response.json()).data?.ppvContent;
      if (item && !isKnownDifferentFanzaProduct(id, item.id) && catalogCodeMatchesWork(id, item.id)) return item;
    } catch { /* next cid */ }
  }
  return null;
}

function applyFanza(facts, item) {
  const productUrl = `https://video.dmm.co.jp/av/content/?id=${encodeURIComponent(item.id)}`;
  const apiLabel = 'FANZA 公開前端 API（台灣 IP）';
  const pageIdx = upsertSource(facts.sources, 'FANZA 商品頁', productUrl);
  const apiIdx = upsertSource(facts.sources, apiLabel, 'https://api.video.dmm.co.jp/graphql');
  const release = japanDate(item.makerReleasedAt);
  const distribution = japanDate(item.deliveryStartDate);
  if (release) addUnique(facts.dates, {type: 'official_release', label: '官方發售日', value: release, source: apiIdx}, (a, b) => a.type === b.type && a.value === b.value);
  if (distribution) addUnique(facts.dates, {type: 'distribution_start', label: '官方配信開始日', value: distribution, source: apiIdx}, (a, b) => a.type === b.type && a.value === b.value);
  if (Number(item.duration) > 0) {
    addUnique(facts.runtimes, {version: '配信版', minutes: Math.round(item.duration / 60), source: apiIdx}, (a, b) => a.version === b.version && a.minutes === b.minutes);
  }
  if (!facts.title_ja && item.title && !isJunk(item.title)) facts.title_ja = item.title;
  if (!facts.maker && item.maker?.name) facts.maker = item.maker.name;
  const director = item.directors?.[0]?.name;
  if (!facts.director && director && !isJunk(director)) {
    facts.director = director;
    facts.director_status = 'listed';
  }
  const series = item.series?.name;
  if (!facts.series && series && !isJunk(series)) {
    facts.series = series;
    facts.series_status = 'listed';
  } else if (facts.series_status === 'pending' && item.series === null) {
    facts.series = null;
    facts.series_status = 'unlisted';
  }
  for (const a of item.actresses ?? []) {
    if (a?.name && !isJunk(a.name)) facts.performers_ja = mergePerformerNames(facts.performers_ja, [a.name]);
  }
  if (facts.performers_ja.length) facts.performers_status = 'listed';
  addUnique(facts.catalog_codes, {version: 'FANZA 品番', code: item.id}, (a, b) => a.code === b.code);
  facts.fetch_status = 'read';
  delete facts.unreadable_reason;
  facts.checked_at = checkedAt;
  return {productUrl, pageIdx, apiIdx, label: item.label?.name && !isJunk(item.label.name) ? item.label.name : null, item};
}

function mergeStudioFacts(existing, built) {
  // Start from existing (or built if none), add studio source and fields.
  const facts = existing ? structuredClone(existing) : structuredClone(built);
  if (!existing) return fillPending(facts);
  const src = built.sources[0];
  const idx = upsertSource(facts.sources, src.label, src.url);
  for (const d of built.dates) addUnique(facts.dates, {...d, source: idx}, (a, b) => a.type === b.type && a.value === b.value);
  for (const r of built.runtimes) {
    const version = r.version === '官方頁' && /DVD/i.test(JSON.stringify(built.catalog_codes)) ? r.version : r.version;
    addUnique(facts.runtimes, {...r, source: idx, version}, (a, b) => a.version === b.version && a.minutes === b.minutes);
  }
  for (const c of built.catalog_codes) addUnique(facts.catalog_codes, c, (a, b) => a.code === b.code);
  if (!facts.title_ja && built.title_ja) facts.title_ja = built.title_ja;
  // Official studio signatures are preferred; FANZA alias/concat forms already in facts are dropped.
  facts.performers_ja = mergePerformerNames(built.performers_ja, facts.performers_ja);
  if (facts.performers_ja.length) facts.performers_status = 'listed';
  if (!facts.director && built.director_status === 'listed') {
    facts.director = built.director;
    facts.director_status = 'listed';
  } else if (facts.director_status === 'pending' && built.director_status !== 'pending') {
    facts.director = built.director;
    facts.director_status = built.director_status;
  }
  if (!facts.series && built.series_status === 'listed' && !isJunk(built.series)) {
    facts.series = built.series;
    facts.series_status = 'listed';
  } else if (facts.series_status === 'pending' && built.series_status !== 'pending') {
    facts.series = isJunk(built.series) ? null : built.series;
    facts.series_status = isJunk(built.series) ? 'unlisted' : built.series_status;
  }
  facts.fetch_status = 'read';
  delete facts.unreadable_reason;
  facts.checked_at = checkedAt;
  facts.schema_version = 1;
  facts.id = existing.id;
  return fillPending(facts);
}

function budgetState(root) {
  const p = join(root, 'japan-ip-budget.json');
  if (!existsSync(p)) return {known: false, remaining: null, cap: 4.75, min: 0.3};
  try {
    const b = JSON.parse(readFileSync(p, 'utf8'));
    const cap = Number(b.cap_usd ?? 4.75);
    const spent = Number(b.spent_usd);
    if (!Number.isFinite(spent)) return {known: false, remaining: null, cap, min: 0.3};
    return {known: true, remaining: Math.round((cap - spent) * 100) / 100, cap, min: 0.3, spent};
  } catch {
    return {known: false, remaining: null, cap: 4.75, min: 0.3};
  }
}

function maybeQueueJapanIp(root, id, reason, budget) {
  const allow = budget.known ? budget.remaining >= budget.min : true; // 額度不明時仍登記，由總控確認後再花費
  const rec = {id, reason, checked_at: checkedAt, budget_known: budget.known, remaining_usd: budget.remaining, queued: allow};
  if (allow) {
    mkdirSync(root, {recursive: true});
    const line = `${checkedAt} ${id} ${reason}\n`;
    const dest = join(root, 'needs-japan-ip.txt');
    const prev = existsSync(dest) ? readFileSync(dest, 'utf8') : '';
    if (!prev.split(/\r?\n/).some((l) => l.includes(id))) appendFileSync(dest, line, 'utf8');
  }
  return rec;
}

function frontmatterScalar(md, key) {
  return (md.match(new RegExp(`^${key}:\\s*(.*)$`, 'm')) || [, ''])[1].replace(/^["']|["']$/g, '');
}

(async () => {
  const factsMod = await import(pathToFileURL(join(WT, 'scripts', 'editorial', 'fetch-official-facts.mjs')).href);
  const matchMod = await import(pathToFileURL(join(WT, 'src', 'lib', 'official-facts-match.mjs')).href);
  const policyMod = await import(pathToFileURL(join(WT, 'src', 'lib', 'official-facts-policy.mjs')).href);
  const {resolveStudioKey, STUDIOS, getHtml, parseOfficialPage, buildFacts, looksLikeWorkPage, isPrefixOnlyGuess} = factsMod;
  // looksLikeWorkPage may be unexported — fallback
  const looksOk = typeof factsMod.looksLikeWorkPage === 'function'
    ? factsMod.looksLikeWorkPage
    : (html, parsed) => Boolean(html && parsed && (parsed.title || Object.keys(parsed.rows || {}).length));
  const {catalogCodeMatchesWork} = matchMod;
  const {validateOfficialFacts} = policyMod;
  let resolveRefreshWrite;
  try {
    ({resolveRefreshWrite} = await import(pathToFileURL(join(WT, 'scripts', 'editorial', 'lib', 'refresh-facts-decision.mjs')).href));
  } catch {
    resolveRefreshWrite = ({incoming, existing = null, align = null}) => {
      if (align && align.ok === false) {
        return {write: false, facts: existing ?? null, usable: false, rejected: true, reason: align.reason || 'mismatch'};
      }
      const facts = incoming ?? null;
      const usable = Boolean(facts && facts.fetch_status === 'read' && ((facts.dates?.length ?? 0) > 0 || (facts.runtimes?.length ?? 0) > 0));
      return {write: true, facts, usable, rejected: false, reason: align?.reason ?? null};
    };
  }

  const reviewPath = join(WT, 'content', 'reviews', `${ID}.md`);
  const factsPath = join(WT, 'data', 'official-facts', `${ID}.json`);
  const sourcePath = join(WT, 'data', 'source-records', `${ID}.json`);
  const listingsPath = join(WT, 'data', 'official-listings', `${ID}.json`);
  if (!existsSync(reviewPath) && !existsSync(sourcePath)) throw new Error(`review and source missing: ${ID}`);

  const review = existsSync(reviewPath) ? readFileSync(reviewPath, 'utf8') : '';
  let source = {};
  try { source = JSON.parse(readFileSync(sourcePath, 'utf8')); } catch { /* none */ }
  const sourcePerformerNames = [
    ...(Array.isArray(source.actress) ? source.actress : (source.actress ? [source.actress] : [])),
    ...(source.source_relations?.performers ?? []).map((p) => p.source_name),
  ].filter((n) => n && !isJunk(n));
  let existing = null;
  if (existsSync(factsPath)) {
    try { existing = JSON.parse(readFileSync(factsPath, 'utf8')); } catch { existing = null; }
  }

  const studioKey = resolveStudioKey(ID, source.studio || frontmatterScalar(review, 'studio'));
  const studio = studioKey ? STUDIOS[studioKey] : null;
  const notes = [];
  if (!review) notes.push('review_not_yet_written');
  const listings = {
    schema_version: 1,
    id: ID,
    checked_at: checkedAt,
    note: '寫稿前刷新（每小時新稿與 OldFix 共用）：只收官方頁或既有公開 API 可核對的項目；不取代來源檔日期。',
    label: null,
    links: [],
    actress_official_x: null,
    fanza_review: {status: 'unrecorded', reason: '既有台灣 IP GraphQL 流程不含評分欄位；未另開日本 IP。', checked_at: checkedAt},
    fanza_chapters: {status: 'unrecorded', reason: '既有台灣 IP GraphQL 流程不含章節欄位；片商官網若無章節表則不編造。', checked_at: checkedAt},
    same_actress_on_site: [],
    japan_ip: null,
  };

  let facts = existing ? structuredClone(existing) : null;
  let studioHtml = null;
  let studioUrl = studio && typeof studio.url === 'function' ? studio.url(ID) : null;
  let studioParsed = null;

  if (studio && studioUrl && !studio.geoBlockedFromTw) {
    const got = await getHtml(studioUrl, {studio});
    studioHtml = got.html;
    if (got.finalUrl) studioUrl = got.finalUrl;
    if (got.status === 200 && studioHtml) {
      studioParsed = parseOfficialPage(studio, studioHtml);
      if (looksOk(studioHtml, studioParsed)) {
        const built = buildFacts({id: ID, studioKey, url: studioUrl, parsed: studioParsed, checkedAt, sourceLabel: studio.label});
        facts = mergeStudioFacts(facts, built);
        const label = extractLabel(studioParsed.rows);
        if (label) listings.label = {value: label, source_url: studioUrl, checked_at: checkedAt};
        listings.links.push({label: studio.label, url: studioUrl, checked_at: checkedAt, opened: true});
        const actressUrl = extractActressHref(studioParsed.rows, studioUrl);
        if (actressUrl) {
          listings.links.push({label: `${studio.label.replace('作品頁', '女優頁')}`, url: actressUrl, checked_at: checkedAt, opened: true});
          const aGot = await getHtml(actressUrl, {studio});
          if (aGot.status === 200 && aGot.html) {
            const xs = personalX(aGot.html, studioHtml);
            if (xs[0]) listings.actress_official_x = {url: xs[0], listed_on: actressUrl, checked_at: checkedAt};
          }
        }
        for (const link of extractPurchaseLinks(studioHtml, studioUrl)) {
          listings.links.push({
            label: link.label,
            url: link.url,
            checked_at: checkedAt,
            opened: false,
            listed_on: studioUrl,
            note: link.kind === 'fanza_dvd' ? '網址取自片商官方作品頁的購買連結；若本機無法開啟該頁，只保留官網提供的網址，不另引用該頁其他欄位。' : '網址取自片商官方作品頁；商品頁資料以 FANZA 公開前端 API 核對為準。',
          });
        }
        notes.push(`studio_ok:${studioKey}`);
      } else {
        notes.push(`studio_unparseable:${studioKey}:http${got.status}`);
      }
    } else {
      notes.push(`studio_unreadable:${studioKey}:http${got.status}`);
    }
  } else if (studio?.geoBlockedFromTw) {
    notes.push(`studio_geo_blocked:${studioKey}`);
    studioUrl = studioUrl || (typeof studio.url === 'function' ? studio.url(ID) : null);
  } else {
    notes.push(studioKey ? `studio_skipped:${studioKey}` : 'studio_unmapped');
  }

  let fanza = null;
  try {
    fanza = await fetchFanzaGraphql(ID, catalogCodeMatchesWork);
  } catch (e) {
    notes.push(`fanza_error:${e.message || e}`);
  }
  if (fanza) {
    if (!facts) {
      facts = fillPending({
        schema_version: 1, id: ID, checked_at: checkedAt, title_ja: null, performers_ja: [],
        dates: [], runtimes: [], director: null, director_status: 'pending',
        series: null, series_status: 'pending', catalog_codes: [], sources: [], pending: [],
        fetch_status: 'read',
      });
    }
    const applied = applyFanza(facts, fanza);
    facts = fillPending(facts);
    if (applied.label && !listings.label) {
      listings.label = {value: applied.label, source_url: 'https://api.video.dmm.co.jp/graphql', also_confirmed_via: applied.productUrl, checked_at: checkedAt};
    } else if (applied.label && listings.label && listings.label.value === applied.label) {
      listings.label.also_confirmed_via = 'https://api.video.dmm.co.jp/graphql';
    } else if (applied.label && listings.label && listings.label.value !== applied.label) {
      listings.label.also_confirmed_via = `FANZA 標籤為 ${applied.label}`;
    }
    if (!listings.links.some((l) => l.url === applied.productUrl)) {
      listings.links.push({label: 'FANZA 配信版商品頁', url: applied.productUrl, checked_at: checkedAt, opened: true, via: '公開前端 GraphQL'});
    }
    notes.push('fanza_ok');
  } else {
    notes.push('fanza_miss');
  }

  if (!facts) {
    const url = studioUrl || `https://video.dmm.co.jp/av/content/?id=${encodeURIComponent(ID.toLowerCase().replace('-', ''))}`;
    facts = fillPending({
      schema_version: 1, id: ID, checked_at: checkedAt, title_ja: null, performers_ja: [],
      dates: [], runtimes: [], director: null, director_status: 'pending',
      series: null, series_status: 'pending', catalog_codes: [],
      sources: [{label: '本次未能讀取官方頁', url, checked_at: checkedAt}],
      pending: [], fetch_status: 'unreadable', unreadable_reason: notes.join('; '),
    });
  }

  const necessaryMissing = facts.dates.length === 0 || facts.runtimes.length === 0;
  const budget = budgetState(ROOT);
  if (necessaryMissing) {
    listings.japan_ip = maybeQueueJapanIp(ROOT, ID, `missing:${[facts.dates.length === 0 ? 'dates' : null, facts.runtimes.length === 0 ? 'runtimes' : null].filter(Boolean).join(',')}`, budget);
    notes.push(listings.japan_ip.queued ? 'japan_ip_queued' : 'japan_ip_not_queued_low_budget');
  } else {
    listings.japan_ip = {queued: false, reason: 'necessary_fields_present', checked_at: checkedAt};
  }


  const cidOf = (url) => {
    const m = String(url).match(/[?&]id=([^&]+)/i) || String(url).match(/cid=([^/&]+)/i);
    return m ? decodeURIComponent(m[1]).toLowerCase() : url;
  };
  listings.links.sort((a, b) => Number(/video\.dmm\.co\.jp/.test(b.url)) - Number(/video\.dmm\.co\.jp/.test(a.url)));
  const finalLinks = [];
  const seen2 = new Set();
  for (const link of listings.links) {
    const kind = /mono\/dvd/i.test(link.url) ? 'dvd' : /av\/content|digital\/videoa/i.test(link.url) ? 'digital' : link.label;
    const key = `${kind}:${cidOf(link.url)}`;
    if (seen2.has(key)) continue;
    seen2.add(key);
    finalLinks.push(link);
  }
  listings.links = finalLinks;

  listings.same_actress_on_site = scanSameActress(WT, ID, [...(facts.performers_ja || []), ...sourcePerformerNames]).map((x) => ({
    ...x, found_by: 'repo search content/reviews for same actress name', checked_at: checkedAt,
  }));

  // source page link for convenience (not a studio official page)
  const sourceUrl = frontmatterScalar(review, 'sourceUrl') || source.source_url || '';
  if (sourceUrl && /^https:\/\//.test(sourceUrl)) {
    listings.links.push({label: '本站來源頁', url: sourceUrl, checked_at: checkedAt, opened: false, note: '供核對來源檔，不是片商官網'});
  }

  let align = null;
  if (facts.fetch_status === 'read') {
    try {
      if (source && matchMod.factsAlignWithSiteWork) {
        align = matchMod.factsAlignWithSiteWork(ID, facts, source);
      }
    } catch (e) {
      align = {ok: false, reason: `align_error:${e.message || e}`};
    }
  }
  const decision = resolveRefreshWrite({incoming: facts, existing, align});
  if (decision.rejected) {
    notes.push(`align_rejected:${decision.reason}`);
    const brief = decision.facts
      ? `本次刷新抓到的資料與本作對不上（${decision.reason}），已停止寫入，保留原本已驗證的 official-facts。寫稿請只用既有檔案，不要用這次新抓的內容。`
      : `本次刷新抓到的資料與本作對不上（${decision.reason}），已停止寫入。官方資料尚無紀錄。`;
    if (OUT) {
      mkdirSync(dirname(OUT), {recursive: true});
      writeFileSync(OUT, JSON.stringify({id: ID, notes, usable: false, rejected: true, reason: decision.reason, brief, facts_path: factsPath, listings_path: listingsPath}, null, 2) + '\n', 'utf8');
    }
    console.log(JSON.stringify({
      event: 'oldfix_refresh_facts',
      movie_id: ID,
      fetch_status: decision.facts?.fetch_status ?? 'rejected',
      notes,
      dates: decision.facts?.dates?.length ?? 0,
      runtimes: decision.facts?.runtimes?.length ?? 0,
      same_actress: decision.facts ? listings.same_actress_on_site.length : 0,
      usable: false,
      rejected: true,
      reason: decision.reason,
      brief,
    }));
    // 回傳失敗（exit 3）：呼叫端要跳過這次更新，不把對不上的資料交給寫手。
    process.exitCode = 3;
    return;
  }

  facts = decision.facts;
  validateOfficialFacts(facts, ID);
  const stored = createOrReadOfficialFacts(factsPath, facts);
  facts = stored.facts;
  validateOfficialFacts(facts, ID);
  if (!stored.created) notes.push('existing_official_facts_preserved');
  const usable = resolveRefreshWrite({incoming: facts}).usable;
  mkdirSync(dirname(listingsPath), {recursive: true});
  writeFileSync(listingsPath, `${JSON.stringify(listings, null, 2)}\n`, 'utf8');

  const brief = renderBrief({id: ID, facts, listings, notes, checkedAt, source});
  if (OUT) {
    mkdirSync(dirname(OUT), {recursive: true});
    writeFileSync(OUT, JSON.stringify({id: ID, notes, usable, brief, facts_path: factsPath, listings_path: listingsPath}, null, 2) + '\n', 'utf8');
  }
  const result = {
    event: 'oldfix_refresh_facts',
    movie_id: ID,
    fetch_status: facts.fetch_status,
    notes,
    dates: facts.dates.length,
    runtimes: facts.runtimes.length,
    same_actress: listings.same_actress_on_site.length,
    usable,
    brief,
  };
  console.log(JSON.stringify(result));
})().catch((e) => {
  console.error(JSON.stringify({event: 'oldfix_refresh_facts_error', movie_id: ID, error: String(e.stack || e)}));
  process.exit(1);
});

function renderBrief({id, facts, listings, notes, checkedAt, source}) {
  const lines = [];
  lines.push(`【已核對的官方事實（核對日 ${checkedAt}）】`);
  lines.push('以下每條都已打開官方來源或既有公開 API。寫正文時只能用這些事實與來源檔；缺的寫「尚無紀錄」，不要用記憶補數字。');
  const src = (i) => facts.sources[i] ? `${facts.sources[i].label} ${facts.sources[i].url}` : '';
  for (const d of facts.dates) lines.push(`- ${d.label}：${d.value}（${src(d.source)}）`);
  if (!facts.dates.length) lines.push('- 官方日期：尚無紀錄');
  if (source?.release_date) lines.push(`- 本站來源檔日期：${source.release_date}（類型尚未核實，保留原值，不改稱為官方發售或配信開始）`);
  for (const r of facts.runtimes) lines.push(`- 片長 ${r.version}：${r.minutes} 分鐘（${src(r.source)}）`);
  if (!facts.runtimes.length) lines.push('- 片長：尚無紀錄');
  for (const c of facts.catalog_codes) lines.push(`- 品番 ${c.version}：${c.code}`);
  if (facts.maker) lines.push(`- 片商（官方資料）：${facts.maker}`);
  lines.push(`- 導演：${facts.director_status === 'listed' ? facts.director : facts.director_status === 'unlisted' ? '官方頁未列' : '尚無紀錄'}`);
  lines.push(`- 系列：${facts.series_status === 'listed' ? facts.series : facts.series_status === 'unlisted' ? '官方頁未列' : '尚無紀錄'}`);
  if (listings.label) lines.push(`- 標籤／レーベル：${listings.label.value}（${listings.label.source_url}）`);
  else lines.push('- 標籤／レーベル：尚無紀錄');
  if (facts.performers_ja?.length) lines.push(`- 官方日文演員名：${facts.performers_ja.join('、')}`);
  if (listings.actress_official_x) lines.push(`- 女優官方 X：${listings.actress_official_x.url}（列於 ${listings.actress_official_x.listed_on}；只寫帳號位置，不轉述貼文）`);
  else lines.push('- 女優官方 X：官方女優頁未列或本次未讀到，故尚無紀錄（不要自行搜尋補上）');
  lines.push('- FANZA 評價分數：尚無紀錄');
  lines.push('- 官方章節表：尚無紀錄（沒有章節表就不要寫分段）');
  if (listings.same_actress_on_site.length) {
    lines.push('- 本站同女優已發布評析（用程式掃描 content/reviews，請做成內部連結）：');
    for (const w of listings.same_actress_on_site) lines.push(`  - [${w.id}](${w.path}) ${w.title || ''}`.trim());
  } else {
    lines.push('- 本站同女優其他已發布評析：程式掃描後沒有找到，寫「目前本站沒有其他已發布的同演員評析頁」或尚無紀錄，不要憑印象列番號');
  }
  if (listings.links.length) {
    lines.push('- 正版外連（只列下面這些，聯盟後綴已去掉）：');
    for (const l of listings.links) lines.push(`  - ${l.label}：${l.url}${l.note ? `（${l.note}）` : ''}`);
  }
  if (listings.japan_ip?.queued) lines.push(`- 必要欄仍缺，已把番號登記到 OldFix needs-japan-ip.txt，待總控確認額度後合批。正文對缺欄寫尚無紀錄。`);
  lines.push(`- 刷新備註：${notes.join('; ') || 'ok'}`);
  return lines.join('\n');
}
