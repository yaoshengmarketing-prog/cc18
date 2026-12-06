import {mkdirSync, readFileSync, writeFileSync, existsSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {
  PUBLIC_WEB_ATTRIBUTION, VARIANT_LABEL, allowedGrades, needsPublicWebAttribution,
  performerFields, isOfficialPrivateFactSource, validateSupplement,
} from './data-completeness-model.mjs';

export const PERFORMER_FIELD_LABELS = {
  '官方中文主名': 'name_official_zh',
  '台灣市場中文主名': 'name_tw_market',
  '本站中文主名': 'name_site_translation',
  '日文藝名': 'name_ja',
  '羅馬拼音': 'name_romaji',
  '別名': 'aliases',
  '出道日': 'debut',
  '出道作': 'debut_work',
  '經紀公司': 'agency',
  '官方 X': 'official_x',
  '官方 IG': 'official_ig',
  '官方部落格': 'official_blog',
  '生日': 'birth_date',
  '身高': 'height_cm',
  '胸圍': 'bust_cm',
  '腰圍': 'waist_cm',
  '臀圍': 'hip_cm',
  '活動狀態': 'status',
  '狀態日期': 'status_date',
  '專屬片商': 'exclusive_studio',
  '改名紀錄': 'name_change',
};

export const MEASUREMENT_FIELDS = new Set(['height_cm', 'bust_cm', 'waist_cm', 'hip_cm']);
export const PRIVATE_FACT_FIELDS = new Set(['birth_date', 'height_cm', 'bust_cm', 'waist_cm', 'hip_cm']);

export function unescapeMarkdown(text) {
  return String(text ?? '').replace(/\\([\\`*_{}\[\]()#+\-.!|_])/g, '$1');
}

export function downgradeUnofficialPrivateFact(field, entry) {
  if (!PRIVATE_FACT_FIELDS.has(field) || entry.source_grade !== 'A' || isOfficialPrivateFactSource(entry)) {
    return entry;
  }
  return {...entry, source_grade: 'B', attribution: PUBLIC_WEB_ATTRIBUTION};
}


const arg = (name, fallback = null) => {
  const hit = process.argv.find((item) => item.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};

export function cleanUrl(raw) {
  if (!raw) return '';
  let text = String(raw).replace(/\\([.:/?#&=%])/g, '$1').trim();
  text = text.replace(/[?&]utm_source=chatgpt\.com/ig, '').replace(/\?&/g, '?').replace(/[?&]$/g, '');
  if (!text || text === '無') return '';
  if (!/^https?:\/\//i.test(text) && /^[a-z0-9.-]+\.[a-z]{2,}(?:\/.*)?$/i.test(text)) {
    text = `https://${text}`;
  }
  try {
    const url = new URL(text);
    if (!/^https?:$/i.test(url.protocol) || !url.hostname) {
      return url.hostname ? `https://${url.hostname}` : '';
    }
    for (const key of [...url.searchParams.keys()]) {
      if (/^utm_/i.test(key)) url.searchParams.delete(key);
    }
    url.hash = '';
    let href = url.toString();
    if (url.pathname === '/' && !url.search) href = href.replace(/\/$/, '');
    return href;
  } catch {
    const host = text.replace(/^https?:\/\//i, '').split('/')[0];
    return host && /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(host) ? `https://${host}` : '';
  }
}

export function parseSources(cell) {
  if (!cell || cell.trim() === '無') return [];
  return cell.split(/[；;]/).map((part) => part.trim()).filter(Boolean).flatMap((part) => {
    const mark = part.match(/（([ABCD])([^）]*)）\s*$/u);
    const grade = mark ? mark[1] : null;
    const note = mark ? mark[2].replace(/^，/, '').trim() : '';
    const url = cleanUrl(mark ? part.slice(0, mark.index) : part);
    return url ? [{url, grade, note}] : [];
  });
}

export function isNotFound(value) {
  const text = String(value ?? '').trim();
  return !text || text === '無' || text === '找不到' || text === '現任專屬找不到';
}

function splitAnswer(answer) {
  let text = unescapeMarkdown(String(answer ?? '')).trim();
  if (isNotFound(text)) return null;
  text = text.replace(/^現任專屬找不到[；;]?\s*/, '');
  text = text.replace(/[；;]?\s*現任專屬找不到\s*$/, '');
  if (isNotFound(text)) return null;
  const variants = [];
  const cutters = [
    /；又寫\s*/,
    /；又譯：?\s*/,
    /；另有說法：\s*/,
    /；另有(?:\d{4}\s*年)?舊資料記載\s*/,
    /；另有舊資料記載\s*/,
  ];
  for (const cutter of cutters) {
    const parts = text.split(cutter);
    if (parts.length > 1) {
      text = parts[0].trim();
      for (const piece of parts.slice(1)) {
        for (const item of piece.split(/[、，]/).map((value) => value.replace(/^舊資料\s*/, '').trim()).filter(Boolean)) {
          if (!isNotFound(item)) variants.push(item);
        }
      }
      break;
    }
  }
  return {primary: text, variants};
}

export function normalizeComparable(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  const text = String(value ?? '').normalize('NFKC').replace(/\s+/g, '').replace(/厘米|公分/g, 'cm').trim();
  const measured = text.match(/^(\d+(?:\.\d+)?)(?:cm)?$/i);
  if (measured) return String(Number(measured[1]));
  return text.toLowerCase();
}

export function sameValue(left, right) {
  return normalizeComparable(left) === normalizeComparable(right) && normalizeComparable(left) !== '';
}

export function coerceValue(field, raw) {
  if (MEASUREMENT_FIELDS.has(field)) {
    const match = String(raw).normalize('NFKC').replace(/\s+/g, '').match(/^(\d+(?:\.\d+)?)(?:cm)?(?:（.*）)?$/u);
    if (match) return Number(match[1]);
  }
  return String(raw).trim();
}

function pickPrimarySources(sources, variantTexts) {
  const variantLike = (source) => /舊值|異說|舊資料/.test(source.note || '');
  const official = sources.filter((source) => source.grade === 'A' && !variantLike(source));
  const rest = sources.filter((source) => !official.includes(source) && !variantLike(source));
  const leftover = sources.filter((source) => variantLike(source));
  return {
    primary: official.length ? official : rest.length ? rest : sources,
    variantSources: leftover,
    variantTexts,
  };
}

function bestGrade(sources) {
  for (const grade of allowedGrades) {
    if (sources.some((source) => source.grade === grade)) return grade;
  }
  return 'D';
}

function toEntry(field, value, sources, verifiedAt, extras = {}) {
  const grade = bestGrade(sources);
  const source = sources.find((item) => item.grade === grade) ?? sources[0];
  const entry = {
    value: coerceValue(field, value),
    source_url: source.url,
    verified_at: verifiedAt,
    source_grade: grade,
  };
  if (grade !== 'A') entry.attribution = PUBLIC_WEB_ATTRIBUTION;
  if (sources.length > 1) entry.agreement_count = sources.length;
  return downgradeUnofficialPrivateFact(field, {...entry, ...extras});
}

function toVariant(field, value, source, verifiedAt) {
  const grade = source.grade && allowedGrades.includes(source.grade) ? source.grade : 'D';
  const variant = {
    value: coerceValue(field, value),
    source_url: source.url,
    verified_at: verifiedAt,
    source_grade: grade,
    label: VARIANT_LABEL,
  };
  if (grade !== 'A') variant.attribution = PUBLIC_WEB_ATTRIBUTION;
  return downgradeUnofficialPrivateFact(field, variant);
}

export function parseResearchAnswers(markdown) {
  const questions = [];
  const chunks = markdown.split(/^## \*\*題\s+/mu).slice(1);
  for (const chunk of chunks) {
    const header = chunk.match(/^(\d+)\s*｜\s*(.+?)（(\d+)）\*\*/u);
    if (!header) continue;
    const rows = [];
    for (const line of chunk.split(/\r?\n/)) {
      const row = line.match(/^\|\s*(\d+)-([^|]+?)\s*\|\s*([^|]*?)\s*\|\s*([^|]*?)\s*\|\s*([^|]*?)\s*\|$/);
      if (!row) continue;
      rows.push({
        number: Number(row[1]),
        label: row[2].trim(),
        answer: row[3].trim(),
        sources: row[4].trim(),
        agreement: row[5].trim(),
      });
    }
    questions.push({
      number: Number(header[1]),
      name: header[2].trim(),
      source_actor_id: `cc18.tv:actor:${header[3]}`,
      id: `cc18-tv-actor-${header[3]}`,
      rows,
    });
  }
  return questions;
}

export function rowsToIncomingFacts(question, verifiedAt) {
  const facts = {};
  for (const row of question.rows) {
    const field = PERFORMER_FIELD_LABELS[row.label];
    if (!field) continue;
    const split = splitAnswer(row.answer);
    if (!split) continue;
    const sources = parseSources(row.sources);
    if (!sources.length) continue;
    const picked = pickPrimarySources(sources, split.variants);
    if (!picked.primary.length) continue;
    const entry = toEntry(field, split.primary, picked.primary, verifiedAt);
    if (Number.isFinite(Number(row.agreement)) && !entry.agreement_count) {
      entry.agreement_count = Number(row.agreement);
    }
    const variants = [];
    split.variants.forEach((text, index) => {
      const source = picked.variantSources[index] || picked.variantSources[0] || picked.primary.at(-1);
      variants.push(toVariant(field, text, source, verifiedAt));
    });
    picked.variantSources.forEach((source, index) => {
      if (index < split.variants.length) return;
      // annotated as 舊值/異說 but no separate text: skip, already used as note
    });
    if (variants.length) entry.variants = uniqueVariants(variants);
    facts[field] ??= [];
    facts[field].push(entry);
  }
  return facts;
}

function uniqueVariants(variants) {
  const seen = new Set();
  return variants.filter((variant) => {
    const key = `${normalizeComparable(variant.value)}|${variant.source_url}|${variant.source_grade}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function existingA(entries) {
  return (entries ?? []).filter((entry) => entry.source_grade === 'A');
}

function pushUniqueVariant(entry, variant) {
  entry.variants ??= [];
  if (sameValue(entry.value, variant.value)) return 'skipped_same';
  if (entry.variants.some((item) => sameValue(item.value, variant.value))) return 'skipped_same';
  entry.variants.push(variant);
  return 'variant';
}

export function mergeFacts(existingFacts, incomingFacts) {
  const facts = structuredClone(existingFacts ?? {});
  const summary = {added: {A: 0, B: 0, C: 0, D: 0}, variant_added: {A: 0, B: 0, C: 0, D: 0}, variants: 0, skipped: 0, preserved_a: 0};
  for (const [field, incomingList] of Object.entries(incomingFacts)) {
    facts[field] ??= [];
    for (const incoming of incomingList) {
      const current = facts[field];
      const official = existingA(current);
      if (official.some((entry) => sameValue(entry.value, incoming.value))) {
        summary.skipped += 1;
        continue;
      }
      if (official.length) {
        const target = official[0];
        const result = pushUniqueVariant(target, {
          value: incoming.value,
          source_url: incoming.source_url,
          verified_at: incoming.verified_at,
          source_grade: incoming.source_grade,
          label: VARIANT_LABEL,
          ...(incoming.source_grade !== 'A' ? {attribution: PUBLIC_WEB_ATTRIBUTION} : {}),
        });
        if (result === 'variant') {
          summary.variants += 1;
          summary.variant_added[incoming.source_grade] += 1;
          summary.preserved_a += 1;
        } else summary.skipped += 1;
        for (const variant of incoming.variants ?? []) {
          if (pushUniqueVariant(target, variant) === 'variant') {
            summary.variants += 1;
            summary.variant_added[variant.source_grade] += 1;
          }
        }
        continue;
      }
      if (current.some((entry) => sameValue(entry.value, incoming.value) && entry.source_grade === incoming.source_grade)) {
        summary.skipped += 1;
        continue;
      }
      current.push(incoming);
      summary.added[incoming.source_grade] += 1;
      for (const variant of incoming.variants ?? []) {
        summary.variants += 1;
        summary.variant_added[variant.source_grade] += 1;
      }
    }
  }
  return {facts, summary};
}

export function performerPath(root, id) {
  return join(root, 'data', 'performer-profiles-extra', `${id}.json`);
}

export function importPerformerAnswers({markdown, root, verifiedAt, dryRun = false}) {
  const questions = parseResearchAnswers(markdown);
  const reports = [];
  let totals = {added: {A: 0, B: 0, C: 0, D: 0}, variant_added: {A: 0, B: 0, C: 0, D: 0}, variants: 0, skipped: 0, preserved_a: 0, written: 0};
  for (const question of questions) {
    const incoming = rowsToIncomingFacts(question, verifiedAt);
    const path = performerPath(root, question.id);
    const existing = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {schema_version: 1, id: question.id, facts: {}};
    const merged = mergeFacts(existing.facts, incoming);
    const record = {schema_version: 1, id: question.id, facts: merged.facts};
    const errors = validateSupplement(record, question.id, performerFields);
    if (errors.length) {
      throw new Error(`${question.id} failed validation: ${errors.join(', ')}`);
    }
    const changed = JSON.stringify(existing) !== JSON.stringify(record);
    if (changed && !dryRun) {
      mkdirSync(dirname(path), {recursive: true});
      writeFileSync(path, `${JSON.stringify(record, null, 2)}\n`);
    }
    for (const grade of allowedGrades) {
      totals.added[grade] += merged.summary.added[grade];
      totals.variant_added[grade] += merged.summary.variant_added[grade];
    }
    totals.variants += merged.summary.variants;
    totals.skipped += merged.summary.skipped;
    totals.preserved_a += merged.summary.preserved_a;
    if (changed) totals.written += 1;
    reports.push({
      id: question.id,
      name: question.name,
      path,
      changed,
      ...merged.summary,
    });
  }
  return {questions: questions.length, totals, reports};
}

const isMain = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;
if (isMain) {
  const answers = arg('answers');
  const root = resolve(arg('root', process.cwd()));
  const verifiedAt = arg('verified-at', '2026-12-07');
  const kind = arg('kind', 'performer');
  const dryRun = process.argv.includes('--dry-run');
  if (!answers) {
    console.error('用法: node scripts/data/import-research-answers.mjs --answers=<答案檔> [--root=.] [--verified-at=YYYY-MM-DD] [--kind=performer] [--dry-run]');
    process.exit(2);
  }
  if (kind !== 'performer') {
    console.error(`尚未支援 kind=${kind}，目前可匯入女優資料（--kind=performer）`);
    process.exit(2);
  }
  const result = importPerformerAnswers({
    markdown: readFileSync(answers, 'utf8'),
    root,
    verifiedAt,
    dryRun,
  });
  console.log(JSON.stringify(result, null, 2));
}
