// Merge a second AI answer set (Gemini table 姓名｜欄位｜答案｜來源網址) into data/performer-profiles-extra
// that was already filled from the first answer set. Agreement is counted, disagreement follows the majority
// rule (two sources: keep the official / higher-grade one as the main value, the other goes to variants).
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {
  PUBLIC_WEB_ATTRIBUTION, VARIANT_LABEL, performerFields, validateSupplement,
} from './data-completeness-model.mjs';
import {
  PRIVATE_TEXT, ageUnder18, cleanUrl, downgradeUnofficialPrivateFact, normalizeComparable, parseDateHead,
  parseResearchAnswers, performerPath, resolveSourceGrade,
} from './import-research-answers.mjs';

export const GEMINI_FIELD_LABELS = {
  '台灣常用中文名': 'name_tw_market',
  '日文藝名': 'name_ja',
  '出道日': 'debut',
  '出道作': 'debut_work',
  '經紀公司': 'agency',
  '專屬片商': 'exclusive_studio',
  '官方 X': 'official_x',
  '官方 IG': 'official_ig',
  '生日': 'birth_date',
  '身高': 'height_cm',
  '活動狀態': 'status',
};
const GRADE_RANK = {A: 0, B: 1, C: 2, D: 3};
const MEASUREMENTS = new Set(['height_cm']);
const NOT_FOUND = /^(?:找不到|未找到|查無|官方未公開|未公開|不明)/u;

export function nameToIdMap(gptMarkdown) {
  return new Map(parseResearchAnswers(gptMarkdown).map((question) => [question.name, question.id]));
}

export function fixUrl(raw) {
  let url = cleanUrl(String(raw ?? '').replace(/\[suspicious link removed\]/g, '').trim());
  if (url && (url.match(/\(/g) ?? []).length > (url.match(/\)/g) ?? []).length) url += ')';
  return url;
}

export function parseGeminiRows(text, names) {
  const rows = [];
  const unmapped = new Set();
  for (const line of String(text).split(/\r?\n/)) {
    const cells = line.split('\t').map((cell) => cell.trim());
    if (cells.length < 4 || cells[1] === '欄位') continue;
    const field = GEMINI_FIELD_LABELS[cells[1]];
    if (!field) continue;
    const id = names.get(cells[0]);
    if (!id) { unmapped.add(cells[0]); continue; }
    let url = fixUrl(cells[3]);
    const handle = cells[2].match(/@([A-Za-z0-9._]+)/u)?.[1];
    // the answer sheet sometimes blanks account links as "[suspicious link removed]"; rebuild them from the handle
    if (!url && handle && field === 'official_x') url = `https://x.com/${handle}`;
    if (!url && handle && field === 'official_ig') url = `https://www.instagram.com/${handle}/`;
    rows.push({id, name: cells[0], label: cells[1], field, answer: cells[2], url});
  }
  return {rows, unmapped: [...unmapped]};
}

const head = (value) => String(value).split(/[（(]/u)[0].trim();
const inside = (value) => (String(value).match(/[（(]([^）)]*)[）)]?/u) ?? [])[1]?.trim() ?? '';

// Turn one Gemini answer into {field, value, note, variants} candidates; returns [] when there is nothing to write.
function exclusiveStudioFromNotFound(text) {
  if (!/^(?:無|找不到)/u.test(text)) return null;
  const note = inside(text) || text.replace(/^(?:無|找不到)\s*/u, '').trim();
  if (note && !NOT_FOUND.test(note) && note !== text) return `目前無專屬片商：${note}`;
  return null;
}

export function geminiCandidates(row) {
  const text = String(row.answer ?? '').replace(/\[suspicious link removed\]/g, '').replace(/\s+/g, ' ').trim();
  if (!text) return [];
  if (row.field === 'exclusive_studio') {
    const explained = exclusiveStudioFromNotFound(text);
    if (explained) return [{field: 'exclusive_studio', value: explained, note: '', variants: []}];
  }
  if (NOT_FOUND.test(text)) return [];
  const out = [];
  const add = (field, value, note = '', variants = []) => {
    if (value === '' || value === undefined || value === null) return;
    out.push({field, value, note, variants});
  };
  switch (row.field) {
    case 'name_tw_market': add('name_tw_market', head(text), inside(text)); break;
    case 'name_ja': {
      const paren = inside(text);
      add('name_ja', head(text), paren.split('/')[0].trim());
      const romaji = paren.match(/\/\s*([A-Za-z][A-Za-z .'-]*[A-Za-z])\s*$/u);
      if (romaji) add('name_romaji', romaji[1].trim());
      break;
    }
    case 'debut':
    case 'birth_date': {
      const date = parseDateHead(text);
      if (date) add(row.field, date.value, date.rest);
      break;
    }
    case 'debut_work': {
      const title = text.match(/《(.+?)》/u);
      const rest = title ? text.slice(text.indexOf('》') + 1) : text;
      const code = (rest.match(/番號[：:]\s*([A-Za-z0-9-]+)/u) ?? [])[1];
      const base = title ? title[1].trim() : head(text);
      add('debut_work', code ? `${code}，${base}` : base, inside(rest));
      break;
    }
    case 'agency': add('agency', head(text).split(/[，,]/u)[0].trim(), inside(text) || text.slice(head(text).length).replace(/^[，,\s]+/u, '')); break;
    case 'exclusive_studio': {
      const explained = exclusiveStudioFromNotFound(text);
      if (explained) add('exclusive_studio', explained);
      else if (!/^(?:無|找不到)/u.test(text)) add('exclusive_studio', text);
      break;
    }
    case 'official_x':
    case 'official_ig': {
      const handle = text.match(/@([A-Za-z0-9._]+)/u);
      if (handle) add(row.field, `@${handle[1]}`, text.replace(/https?:\/\/\S+/g, '').replace(/@[A-Za-z0-9._]+/u, '').replace(/[（()）；;，,\s]+/gu, ' ').trim());
      break;
    }
    case 'height_cm': {
      const numbers = [...text.matchAll(/(\d{3}(?:\.\d)?)\s*cm/gi)].map((hit) => Number(hit[1]));
      if (numbers.length) add('height_cm', numbers[0], '', numbers.slice(1).map((value) => ({value, note: ''})));
      break;
    }
    case 'status': add('status', head(text), inside(text)); break;
    default: break;
  }
  return out;
}

const loose = (value) => String(value ?? '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const handleOf = (value) => loose(String(value).replace(/^https?:\/\/[^/]+\//i, '').replace(/^@/, '').split(/[/?]/)[0]);
const statusClass = (value) => (/引退|休業|休止|停止/u.test(value) ? 'out' : /現役|活動中|活躍/u.test(value) ? 'active' : loose(value));
const codes = (value) => String(value).toUpperCase().match(/[A-Z]{2,6}-?\d{2,5}/g)?.map((code) => code.replace('-', '')) ?? [];

export function valuesAgree(field, left, right) {
  if (field === 'debut' || field === 'birth_date' || field === 'status_date') {
    const a = String(left); const b = String(right);
    return a === b || (/^\d{4}(-\d{2}){0,2}$/.test(a) && /^\d{4}(-\d{2}){0,2}$/.test(b) && (a.startsWith(b) || b.startsWith(a)));
  }
  if (MEASUREMENTS.has(field)) return normalizeComparable(left) === normalizeComparable(right);
  if (field === 'official_x' || field === 'official_ig') return handleOf(left) === handleOf(right);
  if (field === 'status') return statusClass(left) === statusClass(right);
  if (field === 'debut_work') {
    const a = codes(left); const b = codes(right);
    if (a.length && b.length) return a.some((code) => b.includes(code));
    const x = loose(left); const y = loose(right);
    return x.length >= 4 && y.length >= 4 && (x.includes(y) || y.includes(x));
  }
  if (field === 'exclusive_studio') {
    const tokens = (value) => String(value).split(/[、，,；;（）() /：:]/u).map(loose).filter((token) => token.length >= 3);
    const a = tokens(left); const b = tokens(right);
    return a.some((token) => b.some((other) => token.includes(other) || other.includes(token)));
  }
  const x = loose(left); const y = loose(right);
  return x !== '' && (x === y || (['agency', 'name_ja', 'name_tw_market', 'name_romaji'].includes(field) && x.length >= 4 && y.length >= 4 && (x.includes(y) || y.includes(x))));
}

function pickPrimary(entries) {
  return entries.find((entry) => entry.source_grade === 'A') ?? [...entries].sort((a, b) => (
    (b.agreement_count ?? 1) - (a.agreement_count ?? 1) || GRADE_RANK[a.source_grade] - GRADE_RANK[b.source_grade]))[0];
}

const asVariant = (entry) => ({
  value: entry.value, source_url: entry.source_url, verified_at: entry.verified_at, source_grade: entry.source_grade,
  label: VARIANT_LABEL, ...(entry.source_grade !== 'A' ? {attribution: PUBLIC_WEB_ATTRIBUTION} : {}), ...(entry.note ? {note: entry.note} : {}),
});

function addVariant(target, variant) {
  target.variants ??= [];
  if (valuesAgree('x', target.value, variant.value) || normalizeComparable(target.value) === normalizeComparable(variant.value)) return false;
  if (target.variants.some((item) => normalizeComparable(item.value) === normalizeComparable(variant.value))) return false;
  target.variants.push(variant);
  return true;
}

export function mergeSecondOpinion(existingFacts, candidatesByRow, verifiedAt) {
  const facts = structuredClone(existingFacts ?? {});
  const stats = {agree: 0, conflict: 0, added: 0, unchanged: 0, rows: []};
  for (const {row, candidates} of candidatesByRow) {
    for (const candidate of candidates) {
      const grade = resolveSourceGrade({url: row.url, grade: null});
      let entry = {
        value: candidate.value, source_url: row.url, verified_at: verifiedAt, source_grade: grade,
        ...(grade !== 'A' ? {attribution: PUBLIC_WEB_ATTRIBUTION} : {}),
        ...(candidate.note ? {note: candidate.note} : {}),
      };
      entry = downgradeUnofficialPrivateFact(candidate.field, entry);
      const variants = candidate.variants.map((item) => asVariant({...entry, value: item.value, note: item.note || ''}));
      const list = (facts[candidate.field] ??= []);
      const record = {id: row.id, field: candidate.field};
      const match = list.find((item) => valuesAgree(candidate.field, item.value, candidate.value));
      if (!list.length) {
        if (variants.length) entry.variants = variants;
        entry.models = ['gemini'];
        list.push(entry);
        stats.added += 1;
        stats.rows.push({...record, result: 'added'});
      } else if (match) {
        if ((match.models ?? []).includes('gemini')) {
          stats.unchanged += 1;
          stats.rows.push({...record, result: 'unchanged'});
        } else {
          match.also_sources = [...(match.also_sources ?? []), {source_url: row.url, source_grade: grade, verified_at: verifiedAt}];
          match.models = [...(match.models ?? ['gpt']), 'gemini'];
          match.agreement_count = (match.agreement_count ?? 1) + 1;
          if (/^\d{4}(-\d{2}){0,2}$/.test(String(match.value)) && match.source_grade !== 'A' && /^\d{4}-\d{2}-\d{2}$/.test(String(candidate.value))
              && String(candidate.value).startsWith(String(match.value)) && candidate.value !== match.value) match.value = candidate.value;
          stats.agree += 1;
          stats.rows.push({...record, result: 'agree'});
        }
        for (const variant of variants) addVariant(match, variant);
      } else {
        const chosen = pickPrimary(list);
        if (chosen.source_grade !== 'A' && GRADE_RANK[grade] < GRADE_RANK[chosen.source_grade]) {
          const promoted = {...entry, models: ['gemini'], variants: [asVariant(chosen), ...(chosen.variants ?? []), ...variants]};
          list[list.indexOf(chosen)] = promoted;
        } else {
          addVariant(chosen, asVariant(entry));
          for (const variant of variants) addVariant(chosen, variant);
        }
        stats.conflict += 1;
        stats.rows.push({...record, result: 'conflict'});
      }
    }
  }
  return {facts, stats};
}

export function importSecondOpinion({geminiText, gptMarkdown, root, verifiedAt, dryRun = false}) {
  const names = nameToIdMap(gptMarkdown);
  const {rows, unmapped} = parseGeminiRows(geminiText, names);
  const byId = new Map();
  const skipped = {not_found: 0, private_blocked: 0, minor_blocked: 0};
  for (const row of rows) {
    const candidates = geminiCandidates(row);
    if (!candidates.length || !row.url) { skipped.not_found += 1; continue; }
    const safe = candidates.filter((candidate) => {
      if (PRIVATE_TEXT.test(`${candidate.value} ${candidate.note}`)) { skipped.private_blocked += 1; return false; }
      if (ageUnder18(candidate.field, candidate.value)) { skipped.minor_blocked += 1; return false; }
      return true;
    });
    if (!safe.length) continue;
    if (!byId.has(row.id)) byId.set(row.id, []);
    byId.get(row.id).push({row, candidates: safe});
  }
  const totals = {agree: 0, conflict: 0, added: 0, unchanged: 0, written: 0, ...skipped};
  const reports = [];
  const detail = [];
  for (const [id, items] of byId) {
    const path = performerPath(root, id);
    const existing = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {schema_version: 1, id, facts: {}};
    const merged = mergeSecondOpinion(existing.facts, items, verifiedAt);
    const record = {schema_version: 1, id, facts: merged.facts};
    const errors = validateSupplement(record, id, performerFields);
    if (errors.length) throw new Error(`${id} failed validation: ${errors.join(', ')}`);
    const changed = JSON.stringify(existing) !== JSON.stringify(record);
    if (changed && !dryRun) {
      mkdirSync(dirname(path), {recursive: true});
      writeFileSync(path, `${JSON.stringify(record, null, 2)}\n`);
    }
    for (const key of ['agree', 'conflict', 'added', 'unchanged']) totals[key] += merged.stats[key];
    if (changed) totals.written += 1;
    reports.push({id, changed, agree: merged.stats.agree, conflict: merged.stats.conflict, added: merged.stats.added, unchanged: merged.stats.unchanged});
    detail.push(...merged.stats.rows);
  }
  return {rows: rows.length, unmapped, totals, reports, detail};
}

const arg = (name) => process.argv.find((item) => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? null;
const isMain = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;
if (isMain) {
  const gemini = arg('gemini');
  const namesFrom = arg('names-from');
  if (!gemini || !namesFrom) {
    console.error('用法: node scripts/data/merge-second-opinion.mjs --gemini=<Gemini 答案檔> --names-from=<同一批的 GPT 答案檔> [--root=.] [--verified-at=YYYY-MM-DD] [--dry-run]');
    process.exit(2);
  }
  const result = importSecondOpinion({
    geminiText: readFileSync(gemini, 'utf8'),
    gptMarkdown: readFileSync(namesFrom, 'utf8'),
    root: resolve(arg('root') ?? process.cwd()),
    verifiedAt: arg('verified-at') ?? '2026-12-07',
    dryRun: process.argv.includes('--dry-run'),
  });
  console.log(JSON.stringify({...result, detail: undefined}, null, 2));
}
