// Second-opinion merge for work answers (batches 05–19). Same agreement / majority rules as performers,
// with the uncredited-attribution threshold applied when a performer is written.
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {workFields, validateSupplement, minorTerms} from './data-completeness-model.mjs';
import {PRIVATE_TEXT, isNotFound} from './import-research-answers.mjs';
import {mergeSecondOpinion, fixUrl} from './merge-second-opinion.mjs';
import {
  ATTRIBUTION_FIELDS, STUDENT_AGE_REVIEW_WORKS, WORK_FIELD_LABELS, applyAttributionRule,
  isCatalogCode, normalizeWorkId, parseCreditAnswer, shapeWorkValue, workPath,
} from './import-work-answers.mjs';
import {protectedWork} from './data-completeness-model.mjs';

const hasContent = (value) => value !== undefined && value !== null && value !== '' && (!Array.isArray(value) || value.length > 0);

export function parseGeminiWorkRows(text) {
  const rows = [];
  const unmapped = new Set();
  for (const line of String(text).split(/\r?\n/)) {
    const cells = line.split('\t').map((cell) => cell.trim());
    if (cells.length < 4 || cells[1] === '欄位') continue;
    const field = WORK_FIELD_LABELS[cells[1]];
    if (!field) continue;
    const id = normalizeWorkId(cells[0]);
    if (!isCatalogCode(id)) { unmapped.add(cells[0]); continue; }
    rows.push({id, name: cells[0], label: cells[1], field, answer: cells[2], url: fixUrl(cells[3])});
  }
  return {rows, unmapped: [...unmapped]};
}

export function workGeminiCandidates(row) {
  const text = String(row.answer ?? '').trim();
  if (isNotFound(text) && row.field !== 'credit_evidence') return [];
  if (row.field === 'credit_evidence') {
    const credit = parseCreditAnswer(text);
    if (credit.kind === 'not_found') return [];
    if (credit.kind === 'uncredited') return [{field: 'credit_status', value: 'uncredited', note: credit.note, variants: []}];
    const variants = [];
    return [{field: 'performers_ja', value: credit.name, note: credit.note, variants}];
  }
  const shaped = shapeWorkValue(row.field, text);
  if (!hasContent(shaped.value)) return [];
  return [{field: row.field, value: shaped.value, note: shaped.note ?? '', variants: []}];
}

export function importWorkSecondOpinion({geminiText, root, verifiedAt, dryRun = false}) {
  const {rows, unmapped} = parseGeminiWorkRows(geminiText);
  const byId = new Map();
  const skipped = {not_found: 0, private_blocked: 0, pending_review: 0, protected_skipped: 0};
  for (const row of rows) {
    if (protectedWork(row.id)) { skipped.protected_skipped += 1; continue; }
    if (STUDENT_AGE_REVIEW_WORKS.has(row.id)) { skipped.pending_review += 1; continue; }
    const candidates = workGeminiCandidates(row).map((candidate) => {
      if (ATTRIBUTION_FIELDS.has(candidate.field)) return {...candidate, ...{}};
      return candidate;
    });
    if (!candidates.length || !row.url) { skipped.not_found += 1; continue; }
    const safe = candidates.filter((candidate) => {
      const text = `${typeof candidate.value === 'string' ? candidate.value : JSON.stringify(candidate.value)} ${candidate.note}`;
      if (PRIVATE_TEXT.test(text)) { skipped.private_blocked += 1; return false; }
      if (minorTerms.test(text)) { skipped.pending_review += 1; return false; }
      return true;
    });
    if (!safe.length) continue;
    if (!byId.has(row.id)) byId.set(row.id, []);
    byId.get(row.id).push({row, candidates: safe});
  }
  const totals = {agree: 0, conflict: 0, added: 0, unchanged: 0, written: 0, ...skipped};
  const reports = [];
  for (const [id, items] of byId) {
    const path = workPath(root, id);
    const existing = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {schema_version: 1, id, facts: {}};
    const merged = mergeSecondOpinion(existing.facts, items, verifiedAt);
    for (const field of ATTRIBUTION_FIELDS) {
      for (const entry of merged.facts[field] ?? []) Object.assign(entry, applyAttributionRule(entry));
    }
    const record = {schema_version: 1, id, facts: merged.facts};
    const errors = validateSupplement(record, id, workFields);
    if (errors.length) throw new Error(`${id} failed validation: ${errors.join(', ')}`);
    const changed = JSON.stringify(existing) !== JSON.stringify(record);
    if (changed && !dryRun) {
      mkdirSync(dirname(path), {recursive: true});
      writeFileSync(path, `${JSON.stringify(record, null, 2)}\n`);
    }
    for (const key of ['agree', 'conflict', 'added', 'unchanged']) totals[key] += merged.stats[key];
    if (changed) totals.written += 1;
    reports.push({id, changed, agree: merged.stats.agree, conflict: merged.stats.conflict, added: merged.stats.added, unchanged: merged.stats.unchanged});
  }
  return {rows: rows.length, unmapped, totals, reports};
}

const arg = (name) => process.argv.find((item) => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? null;
const isMain = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;
if (isMain) {
  const gemini = arg('gemini');
  if (!gemini) {
    console.error('用法: node scripts/data/merge-work-second-opinion.mjs --gemini=<Gemini 答案檔> [--root=.] [--verified-at=YYYY-MM-DD] [--dry-run]');
    process.exit(2);
  }
  const result = importWorkSecondOpinion({
    geminiText: readFileSync(gemini, 'utf8'),
    root: resolve(arg('root') ?? process.cwd()),
    verifiedAt: arg('verified-at') ?? '2026-12-07',
    dryRun: process.argv.includes('--dry-run'),
  });
  console.log(JSON.stringify(result, null, 2));
}
