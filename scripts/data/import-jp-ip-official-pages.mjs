#!/usr/bin/env node
// Import saved official page text only. This script never fetches pages or edits official-facts.
import {existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {protectedWork, validateSupplement, workFields} from './data-completeness-model.mjs';
import {catalogCodeMatchesWork} from '../../src/lib/official-facts-match.mjs';

const VERIFIED_AT = '2026-12-07';
// Only an explicit school-age or under-18 statement in the saved official text needs review.
const REVIEW_TERMS = /(?:小学生|中学生|国小|國小|国中|國中|小學|小学|中學|中学|未滿\s*18|未満\s*18|18\s*歳\s*未満|under\s*18)/iu;
const fields = Object.keys(workFields);
const date = (value) => {
  const match = String(value ?? '').match(/^(\d{4})[年/](\d{1,2})[月/](\d{1,2})日?$/u);
  return match ? `${match[1]}-${match[2].padStart(2, '0')}-${match[3].padStart(2, '0')}` : null;
};
const entry = (value, url, note) => ({value, source_url: url, verified_at: VERIFIED_AT, source_grade: 'A', note});
const present = (value) => value !== undefined && value !== null && value !== '' && (!Array.isArray(value) || value.length);

export function parseSavedPage(text) {
  const headers = {};
  const [head, body = ''] = String(text).replace(/\r\n/g, '\n').split(/^簡介:\s*$/mu);
  for (const line of head.split('\n')) {
    const match = line.match(/^([^#]+?):\s+(.*)$/u);
    if (match) headers[match[1].trim()] = match[2].trim();
  }
  return {headers, synopsis: body.split(/^【期間限定/mu)[0].trim()};
}

function titleOf(raw, kind) {
  if (kind === 'mgs') return raw.match(/^「(.+?)」：/u)?.[1] ?? '';
  if (kind === 'heyzo') return raw.replace(/\s*\| HEYZO$/u, '');
  return raw.split(/\s+- アダルトDVD|｜エロ動画/u)[0];
}

export function mapPage(id, page) {
  const h = page.headers;
  if (h['結果'] !== '找到') return {facts: {}, review: false, skipped: h['結果'] || '結果不明'};
  if (!URL.canParse(h['網址'])) throw new Error(`${id}: missing official URL`);
  const url = h['網址'];
  const kind = /mgstage\.com/u.test(url) ? 'mgs' : /heyzo\.com/u.test(url) ? 'heyzo'
    : /\/mono\/dvd\//u.test(url) ? 'dvd' : /video\.dmm\.co\.jp/u.test(url) ? 'fanza' : '';
  if (!kind) throw new Error(`${id}: unsupported official URL`);
  const code = h['品番'] || (kind === 'heyzo' ? `HEYZO-${url.match(/\/movie\/(\d+)/u)?.[1] ?? ''}` : new URL(url).searchParams.get('id'));
  if (!code || !catalogCodeMatchesWork(id, code)) throw new Error(`${id}: catalog code mismatch: ${code}`);
  const review = REVIEW_TERMS.test(`${h['標題']} ${page.synopsis} ${h['ジャンル']} ${h['タグ']}`);
  const note = kind === 'mgs' ? 'MGS動画 商品頁（日本 IP）' : kind === 'heyzo' ? 'HEYZO 官網（日本 IP）'
    : kind === 'dvd' ? 'FANZA 通販 DVD 商品頁（日本 IP）' : 'FANZA 動畫商品頁（日本 IP）';
  const facts = {};
  const put = (key, value) => { if (fields.includes(key) && present(value)) facts[key] = [entry(value, url, note)]; };
  // CEMD pages were collected only to verify the maker. "----" is an empty label.
  if (/^CEMD-(885|889|899)$/u.test(id)) {
    put('maker', h['メーカー']);
    return {facts, review, skipped: ''};
  }
  if (review) {
    // The work is pending review. Keep only non-text facts out of public title/link fields.
    put('label', h['レーベル'] && h['レーベル'] !== '----' ? h['レーベル'] : null);
    put('distribution_start', date(h['配信開始日']));
    put('streaming_runtime', kind === 'mgs' ? Number(h['収録時間']?.match(/\d+/u)?.[0]) || null : null);
    return {facts, review, skipped: ''};
  }
  put('title_ja', titleOf(h['標題'] ?? '', kind));
  put('maker', h['メーカー']);
  put('label', h['レーベル'] && h['レーベル'] !== '----' ? h['レーベル'] : null);
  put('series', h['シリーズ'] && h['シリーズ'] !== '----' ? h['シリーズ'] : null);
  put('synopsis', page.synopsis);
  put('tags', (h['ジャンル'] || h['タグ'] || '').split(/\s+/u).filter(Boolean));
  put('cover', h['封面(og:image)']);
  if (kind === 'mgs') {
    const start = date(h['配信開始日']);
    const minutes = Number(h['収録時間']?.match(/\d+/u)?.[0]) || null;
    put('distribution_start', start);
    put('streaming_runtime', minutes);
    if (start || minutes) put('editions', {edition: 'streaming', ...(start ? {date: start} : {}), ...(minutes ? {minutes} : {})});
    put('official_release', date(h['商品発売日']));
  } else if (kind === 'dvd') {
    const release = date(h['発売日']);
    const minutes = Number(h['収録時間']?.match(/\d+/u)?.[0]) || null;
    put('official_release', release);
    put('dvd_runtime', minutes);
    put('dvd_code', id);
    if (release || minutes) put('editions', {edition: 'dvd', ...(release ? {date: release} : {}), ...(minutes ? {minutes} : {})});
    put('fanza_page', url);
  } else {
    const start = date(h['配信開始日'] || h['配信日']);
    const minutes = kind === 'fanza' ? Number(h['収録時間']?.match(/\d+/u)?.[0]) || null : null;
    put('distribution_start', start);
    put('streaming_runtime', minutes);
    if (start || minutes) put('editions', {edition: 'streaming', ...(start ? {date: start} : {}), ...(minutes ? {minutes} : {})});
    if (kind === 'fanza') {
      put('official_release', date(h['商品発売日']));
      put('fanza_code', code);
      put('fanza_page', url);
    } else put('official_page', url);
  }
  return {facts, review, skipped: ''};
}

const sameValue = (left, right) => JSON.stringify(left) === JSON.stringify(right)
  || (Array.isArray(left) && left.some((item) => JSON.stringify(item) === JSON.stringify(right)));

export function mergeFacts(existing, incoming) {
  const facts = structuredClone(existing);
  const added = [];
  for (const [field, entries] of Object.entries(incoming)) {
    facts[field] ??= [];
    for (const item of entries) {
      if (facts[field].some((old) => sameValue(old.value, item.value))) continue;
      facts[field].push(item);
      added.push(field);
    }
  }
  return {facts, added: [...new Set(added)]};
}

export function importOne(root, inputName, text, {dryRun = false} = {}) {
  const id = inputName.replace(/\.txt$/iu, '').toUpperCase();
  if (protectedWork(id)) return {id, added: [], skipped: 'protected', review: false};
  const page = parseSavedPage(text);
  if (page.headers['番號'] !== id) throw new Error(`${id}: input ID mismatch`);
  const mapped = mapPage(id, page);
  if (mapped.skipped) return {id, added: [], skipped: mapped.skipped, review: mapped.review};
  const path = join(root, 'data/official-facts-extra', `${id}.json`);
  const existing = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {schema_version: 1, id, facts: {}};
  const {facts, added} = mergeFacts(existing.facts, mapped.facts);
  const record = {...existing, facts};
  if (added.length) {
    const errors = validateSupplement(record, id, workFields);
    if (errors.length) throw new Error(`${id}: invalid supplement: ${errors.join(', ')}`);
    if (!dryRun) {
      mkdirSync(join(root, 'data/official-facts-extra'), {recursive: true});
      writeFileSync(path, `${JSON.stringify(record, null, 2)}\n`);
    }
  }
  return {id, added, skipped: '', review: mapped.review};
}

export function importDirectory(root, inputDir, options = {}) {
  return readdirSync(inputDir).filter((name) => /^[A-Z0-9]+-\d+\.txt$/u.test(name)).sort()
    .map((name) => importOne(root, name, readFileSync(join(inputDir, name), 'utf8'), options));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const input = process.argv.find((arg) => arg.startsWith('--input='))?.slice(8);
  if (!input) { console.error('Usage: node scripts/data/import-jp-ip-official-pages.mjs --input=<saved-pages-dir> [--id=ABF-398] [--root=.] [--dry-run]'); process.exit(2); }
  const root = resolve(process.argv.find((arg) => arg.startsWith('--root='))?.slice(7) || '.');
  const id = process.argv.find((arg) => arg.startsWith('--id='))?.slice(5).toUpperCase();
  const options = {dryRun: process.argv.includes('--dry-run')};
  const rows = id ? [importOne(root, `${id}.txt`, readFileSync(join(resolve(input), `${id}.txt`), 'utf8'), options)]
    : importDirectory(root, resolve(input), options);
  for (const row of rows) console.log(JSON.stringify(row));
}
