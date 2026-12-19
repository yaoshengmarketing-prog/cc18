import {PUBLIC_CATALOG_PATTERN} from '../../src/lib/search-miss.mjs';

const noContent = () => new Response(null, {status: 204, headers: {'Cache-Control': 'no-store'}});
const storeMiss = `
  INSERT INTO search_misses (query_type, query_key, result_count, miss_count, last_seen_date)
  VALUES (?1, ?2, 0, 1, ?3)
  ON CONFLICT(query_type, query_key) DO UPDATE SET
    miss_count = miss_count + 1,
    last_seen_date = MAX(last_seen_date, excluded.last_seen_date)
`;

export async function onRequestPost({request, env}) {
  if (env.SEARCH_MISS_ENABLED !== '1' || !env.SEARCH_STATS) return noContent();
  if (request.headers.get('Origin') !== new URL(request.url).origin) return noContent();
  if (request.headers.get('Content-Type') !== 'text/plain;charset=UTF-8') return noContent();
  if (Number(request.headers.get('Content-Length')) > 128) return noContent();
  const reader = request.body?.getReader();
  if (!reader) return noContent();
  let requestText = '';
  const decoder = new TextDecoder();
  let bytes = 0;
  for (;;) {
    const {done, value} = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > 128) {
      await reader.cancel();
      return noContent();
    }
    requestText += decoder.decode(value, {stream: true});
  }
  let payload;
  try { payload = JSON.parse(requestText + decoder.decode()); }
  catch { return noContent(); }
  if (!payload || Object.keys(payload).length !== 2) return noContent();
  const {type, key} = payload;
  const valid = type === 'catalog' ? typeof key === 'string' && PUBLIC_CATALOG_PATTERN.test(key)
    : type === 'other' && key === '';
  if (!valid) return noContent();
  if (type === 'catalog') {
    const prefix = key.split('-')[0].toLowerCase();
    const url = new URL(`/prefixes/${prefix}/`, request.url);
    const response = await env.ASSETS.fetch(new Request(url, {method: 'HEAD'}));
    if (response.status !== 200) return noContent();
  }

  const today = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date());
  await env.SEARCH_STATS.prepare(storeMiss).bind(type, key, today).run();
  return noContent();
}
