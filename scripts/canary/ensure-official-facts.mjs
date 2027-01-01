import {readFile, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {dropConcatenatedPerformerNames, validateOfficialFacts} from '../../src/lib/official-facts-policy.mjs';
import {catalogCodeMatchesWork, factsAlignWithSiteWork} from '../../src/lib/official-facts-match.mjs';
import {autoExclusionDecision} from '../editorial/lib/selection-gate.mjs';
import {fanzaCids, isKnownDifferentFanzaProduct} from '../editorial/lib/fanza-cid-candidates.mjs';
import {loadSkipIds, resolveStudioKey, STUDIOS} from '../editorial/fetch-official-facts.mjs';

const id = process.argv[2]?.trim().toUpperCase();
if (!/^[A-Z0-9]+(?:-[A-Z0-9]+)+$/u.test(id ?? '')) throw new Error('Invalid movie ID');
const root = resolve(import.meta.dirname, '..', '..');
const destination = resolve(root, 'data/official-facts', `${id}.json`);
const checkedAt = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
let existing;
try { existing = JSON.parse(await readFile(destination, 'utf8')); } catch { /* missing */ }
if (existing) {
  const originalNames = existing.performers_ja;
  if (Array.isArray(originalNames) && originalNames.every((name) => typeof name === 'string')) {
    existing.performers_ja = dropConcatenatedPerformerNames(originalNames);
  }
  validateOfficialFacts(existing, id);
  if (existing.performers_ja.length !== originalNames.length) {
    await writeFile(destination, `${JSON.stringify(existing, null, 2)}\n`);
  }
  console.log(JSON.stringify({event: 'official_facts_preflight_passed', movie_id: id, status: 'existing'}));
  process.exit(0);
}
let source;
try { source = JSON.parse(await readFile(resolve(root, 'data/source-records', `${id}.json`), 'utf8')); }
catch { source = {release_date: null, studio: null}; }
const skip = await loadSkipIds();
const studioKey = skip.has(id) ? null : resolveStudioKey(id, source?.studio);
if (!studioKey) {
  console.log(JSON.stringify({event: 'official_facts_preflight_skipped', movie_id: id, reason: skip.has(id) ? 'skip_list' : 'studio_not_required'}));
  process.exit(0);
}
const studio = STUDIOS[studioKey];
const query = 'query($id:ID!){ppvContent(id:$id){id title makerReleasedAt deliveryStartDate duration actresses{name} maker{name} series{name} directors{name} genres{name} description}}';
let found;
for (const cid of fanzaCids(id)) {
  const response = await fetch('https://api.video.dmm.co.jp/graphql', {
    method: 'POST',
    headers: {'content-type': 'application/json', origin: 'https://video.dmm.co.jp', referer: 'https://video.dmm.co.jp/av/'},
    body: JSON.stringify({query, variables: {id: cid}}),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) continue;
  const item = (await response.json()).data?.ppvContent;
  if (item && !isKnownDifferentFanzaProduct(id, item.id) && catalogCodeMatchesWork(id, item.id)) {
    found = item;
    break;
  }
}
let facts;
if (found) {
  const sourceUrl = `https://video.dmm.co.jp/av/content/?id=${encodeURIComponent(found.id)}`;
  const date = (value) => value ? new Date(Date.parse(value) + 9 * 3600000).toISOString().slice(0, 10) : null;
  const release = date(found.makerReleasedAt);
  const distribution = date(found.deliveryStartDate);
  const sensitive = autoExclusionDecision({title: found.title ?? '', description: found.description ?? ''}).excluded
    || /学生|女子校生|小学生|中学生/u.test([found.title, ...(found.genres ?? []).map((genre) => genre.name)].join(' '));
  const dates = [
    release && {type: 'official_release', label: '官方發售日', value: release, source: 0},
    distribution && {type: 'distribution_start', label: '官方配信開始日', value: distribution, source: 0},
  ].filter(Boolean);
  const runtimes = Number(found.duration) > 0 ? [{version: '官方頁', minutes: Math.round(found.duration / 60), source: 0}] : [];
  const director = found.directors?.[0]?.name ?? null;
  const series = found.series?.name ?? null;
  const performers = dropConcatenatedPerformerNames((found.actresses ?? []).map((item) => item.name).filter(Boolean));
  facts = {schema_version: 1, id, checked_at: checkedAt, title_ja: sensitive ? null : found.title ?? null,
    ...(sensitive ? {withheld_fields: ['title_ja']} : {}), performers_ja: performers, dates, runtimes,
    director, director_status: director ? 'listed' : 'unlisted', series, series_status: series ? 'listed' : 'unlisted',
    catalog_codes: [{version: 'FANZA 品番', code: found.id}],
    sources: [{label: 'FANZA 商品頁', url: sourceUrl, checked_at: checkedAt}],
    pending: ['title_ja', 'performers_ja', 'dates', 'runtimes'].filter((field) =>
      ({title_ja: !found.title && !sensitive, performers_ja: !performers.length, dates: !dates.length, runtimes: !runtimes.length}[field])),
    fetch_status: 'read', performers_status: performers.length ? 'listed' : 'unlisted'};
} else {
  const officialUrl = typeof studio?.url === 'function' ? studio.url(id) : `https://www.prestige-av.com/goods?searchText=${encodeURIComponent(id)}`;
  const officialLabel = studio?.geoBlockedFromTw
    ? `${studio.label}（台灣 IP 未能讀取）`
    : `${studio?.label ?? '官方作品頁'}（本次未能讀取）`;
  facts = {schema_version: 1, id, checked_at: checkedAt, title_ja: null, performers_ja: [], dates: [], runtimes: [],
    director: null, director_status: 'pending', series: null, series_status: 'pending', catalog_codes: [],
    sources: [{label: officialLabel, url: officialUrl, checked_at: checkedAt}], pending: ['title_ja', 'performers_ja', 'dates', 'runtimes', 'director', 'series'],
    fetch_status: 'unreadable', performers_status: 'pending', unreadable_reason: studio?.geoBlockedFromTw
      ? 'FANZA GraphQL did not return a matching work from Taiwan IP; official studio page is geo blocked'
      : 'FANZA GraphQL did not return a matching work from Taiwan IP; official studio page was not readable'};
}
validateOfficialFacts(facts, id);
if (found && !factsAlignWithSiteWork(id, facts, source).ok) throw new Error(`${id}: FANZA facts do not align with source record`);
await writeFile(destination, `${JSON.stringify(facts, null, 2)}\n`);
console.log(JSON.stringify({event: 'official_facts_preflight_passed', movie_id: id, status: facts.fetch_status, source_release_date: source.release_date}));
