import {mkdir, writeFile} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';
import {fanzaCids, isKnownDifferentFanzaProduct} from '../editorial/lib/fanza-cid-candidates.mjs';
import {officialTypes} from './data-completeness-audit.mjs';
import {minorTerms, readJson, readOptional, today} from './data-completeness-model.mjs';

const endpoint = 'https://api.video.dmm.co.jp/graphql';
const query = 'query($id:ID!){ppvContent(id:$id){id makerContentId title deliveryStartDate duration maker{name} genres{name} description label{name}}}';
let nextRequest = 0;

async function fetchProduct(cid) {
  for (let retry = 0; retry <= 2; retry++) {
    await delay(Math.max(0, nextRequest - Date.now()));
    nextRequest = Date.now() + 1050;
    try {
      const response = await fetch(endpoint, {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
        headers: {'content-type': 'application/json', origin: 'https://video.dmm.co.jp', referer: 'https://video.dmm.co.jp/av/'},
        body: JSON.stringify({query, variables: {id: cid}}),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const body = await response.json();
      if (body.errors?.length) throw new Error(body.errors.map(({message}) => message).join(', '));
      return {item: body.data?.ppvContent ?? null, attempts: retry + 1};
    } catch (error) {
      if (retry === 2) return {error: error.message, attempts: 3};
    }
  }
}

const baseline = await readJson('reports/data/data-completeness-audit-before.json');
const top = new Set(baseline.top_works.map(({id}) => id));
const candidates = baseline.works.filter((work) => !work.minor && !work.protected)
  .sort((a, b) => Number(top.has(b.id)) - Number(top.has(a.id)) || b.score - a.score || a.id.localeCompare(b.id));
const requested = process.argv.slice(2).filter((arg) => /^[A-Z0-9]+(?:-[A-Z0-9]+)+$/.test(arg));
const limit = requested.length || Number(process.argv[2] ?? 120);
if (!Number.isInteger(limit) || limit < 1) throw new Error('Expected a positive work limit');
const scope = requested.length ? candidates.filter(({id}) => requested.includes(id)) : candidates.slice(0, limit);
const verifiedAt = today();
await mkdir('data/official-facts-extra', {recursive: true});
const outcomesPath = 'reports/data/fanza-check-results.json';
const outcomes = await readOptional(outcomesPath);

for (const {id, sources, states} of scope) {
  if (!requested.length && Object.hasOwn(outcomes, id)) continue;
  const known = sources.map((url) => /^https:\/\/video\.dmm\.co\.jp\/av\/content\//.test(url)
    ? new URL(url).searchParams.get('id') : null).filter(Boolean);
  const cids = [...new Set([...known, ...fanzaCids(id)])].filter((cid) => !isKnownDifferentFanzaProduct(id, cid));
  const checked = [];
  const facts = {};
  const previous = await readOptional(`data/official-facts-extra/${id}.json`);
  let result = '查過候選 CID，沒有核對到精確品番';
  for (const cid of cids) {
    const productUrl = `https://video.dmm.co.jp/av/content/?id=${encodeURIComponent(cid)}`;
    const {item, error, attempts} = await fetchProduct(cid);
    checked.push({url: productUrl, attempts, response: error ?? (item ? '查得商品' : '未找到商品')});
    if (error) {
      result = `API 請求失敗（${error}），可能需日本 IP`;
      break;
    }
    if (!item || item.id !== cid || item.makerContentId?.toUpperCase() !== id) continue;
    const tags = (item.genres ?? []).map(({name}) => name).filter(Boolean);
    if ([item.title, item.description, ...tags].some((value) => minorTerms.test(value ?? ''))) {
      result = '官方原文命中學生／年齡相關用語，待審';
      break;
    }
    const old = await readOptional(`data/official-facts/${id}.json`);
    const listings = await readOptional(`data/official-listings/${id}.json`);
    const conflicting = [];
    const add = (field, value, prior = [], url = endpoint) => {
      if (value == null || value === '' || (Array.isArray(value) && !value.length)) return;
      if (prior.length && !prior.every((oldValue) => oldValue === value)) {
        conflicting.push(field);
      } else if (states[field] !== 'complete') {
        facts[field] = [{value, source_url: url, verified_at: verifiedAt, source_grade: 'A',
          ...(url === endpoint ? {source_product_url: productUrl} : {})}];
      }
    };
    add('label', item.label?.name, listings.label?.value ? [listings.label.value] : []);
    add('tags', tags);
    add('work_types', officialTypes(tags, item.title));
    add('fanza_page', productUrl, known.length ? known.map((value) => `https://video.dmm.co.jp/av/content/?id=${value}`) : []);
    const priorFanzaCodes = (old.catalog_codes ?? []).filter(({version}) => /^FANZA (?:品番|CID)$/iu.test(version)).map(({code}) => code);
    add('fanza_code', cid, priorFanzaCodes);
    const duration = item.duration > 0 ? Math.round(item.duration / 60) : null;
    const deliveryTimestamp = Date.parse(item.deliveryStartDate);
    const delivery = /^\d{4}-\d{2}-\d{2}$/.test(item.deliveryStartDate ?? '') ? item.deliveryStartDate
      : Number.isFinite(deliveryTimestamp) && /(?:Z|[+-]\d{2}:\d{2})$/.test(item.deliveryStartDate)
        ? new Date(deliveryTimestamp + 9 * 3600e3).toISOString().slice(0, 10) : null;
    add('streaming_runtime', duration, (old.runtimes ?? []).filter(({version}) => /配信/.test(version)).map(({minutes}) => minutes));
    add('distribution_start', delivery, (old.dates ?? []).filter(({type}) => type === 'distribution_start').map(({value}) => value));
    if (facts.streaming_runtime || facts.distribution_start) {
      add('editions', {edition: 'streaming', ...(facts.streaming_runtime && {minutes: duration}),
        ...(facts.distribution_start && {date: delivery, date_type: 'distribution_start'})});
    }
    result = conflicting.length ? `已核對商品；待釐清矛盾欄位 ${conflicting.join('、')}` : '核對精確品番成功';
    break;
  }
  if (Object.keys(facts).length) {
    await writeFile(`data/official-facts-extra/${id}.json`, JSON.stringify({
      schema_version: 1, id, facts: {...facts, ...previous.facts},
    }, null, 2) + '\n');
  }
  outcomes[id] = {verified_at: verifiedAt, endpoint, result, checked};
  await writeFile(outcomesPath, JSON.stringify(outcomes, null, 2) + '\n');
  console.log(id, result, Object.keys(facts).join(','));
}
