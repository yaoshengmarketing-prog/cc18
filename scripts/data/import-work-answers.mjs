// Work-answer import for batches 05–11 (uncredited attribution) and 12–19 (editions / compilations).
// Writes only to data/official-facts-extra; never official-facts, and never a page.
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {
  PUBLIC_WEB_ATTRIBUTION, VARIANT_LABEL, allowedGrades, legacyGrade, minorTerms, protectedWork, workFields,
  validateSupplement,
} from './data-completeness-model.mjs';
import {
  PRIVATE_TEXT, cleanUrl, downgradeUnofficialPrivateFact, isNotFound, mergeFacts, normalizeComparable,
  parseAnswerCell, parseDateHead, parseResearchAnswers, parseSources, resolveSourceGrade, sameValue,
  shapeValue,
} from './import-research-answers.mjs';

// Student / age-related works stay review-only: the importer records pending_review and writes nothing.
export const STUDENT_AGE_REVIEW_WORKS = new Set([
  'APNS-423', 'FNS-233', 'CAWB-044', 'CAWB-046', 'DOKS-691', 'QBD-104', 'APAK-337', 'APNS-419', 'DASS-812',
  'MUKD-590', 'AWAW-031', 'HUBLK-081', 'HUNTC-659', 'ALOG-032', 'AWAW-029', 'HUNTC-656',
]);

export const ATTRIBUTION_FIELDS = new Set(['performers_ja', 'performers_zh']);

export const WORK_FIELD_LABELS = {
  ...Object.fromEntries(Object.entries(workFields).map(([key, label]) => [label, key])),
  '演員日文官方署名': 'performers_ja',
  '是否有獨立官方署名證據': 'credit_evidence',
  '女優歸屬／掛名狀態': 'credit_evidence',
  '女優歸屬': 'credit_evidence',
  '女優日文名': 'performers_ja',
  '女優中文名': 'performers_zh',
  '官方發售日': 'official_release',
  '片商': 'maker',
};

const foldWorkLabel = (value) => String(value ?? '').replace(/\s+/g, '');
const WORK_FIELD_LABELS_FOLDED = Object.fromEntries(
  Object.entries(WORK_FIELD_LABELS).map(([label, key]) => [foldWorkLabel(label), key]),
);
export function workFieldFromLabel(label) {
  return WORK_FIELD_LABELS[label] ?? WORK_FIELD_LABELS_FOLDED[foldWorkLabel(label)] ?? '';
}


export const CATALOG_CODE = /^[A-Za-z]{1,8}\d{0,3}-?\d{2,5}[A-Za-z]{0,3}$/u;
export const normalizeWorkId = (value) => String(value ?? '').trim().toUpperCase().replace(/—/g, '-');
export const isCatalogCode = (value) => CATALOG_CODE.test(normalizeWorkId(value));
export function hyphenateCatalogCode(value) {
  const raw = normalizeWorkId(value);
  if (!raw) return '';
  if (raw.includes('-')) return raw;
  const hyphenated = raw.replace(/([A-Z]+)(\d)/u, '$1-$2');
  return isCatalogCode(hyphenated) ? hyphenated : raw;
}
export const workPath = (root, id) => join(root, 'data', 'official-facts-extra', `${id}.json`);

const firstUrl = (text) => (String(text).match(/https?:\/\/[^\s）)\]>（(,，,；;]+/iu) ?? [])[0]?.replace(/[.,;。]+$/u, '') ?? '';

export function parseMinutes(text) {
  const raw = String(text ?? '').normalize('NFKC').trim();
  if (!raw) return null;
  const hours = raw.match(/(\d+)\s*時間(?:\s*(\d+)\s*分)?/u);
  if (hours) return Number(hours[1]) * 60 + Number(hours[2] ?? 0);
  const minutes = raw.match(/(\d+(?:\.\d+)?)\s*(?:分鐘|分|min(?:utes?)?)(?![A-Za-z])/iu);
  if (minutes) return Number(minutes[1]);
  if (/^\d{2,4}$/u.test(raw)) return Number(raw);
  return null;
}

const EDITION_NAME = {
  streaming: 'streaming', 配信: 'streaming', 數位: 'streaming', 数字: 'streaming', digital: 'streaming',
  dvd: 'dvd', DVD: 'dvd',
  blu_ray: 'blu_ray', 'blu-ray': 'blu_ray', bluray: 'blu_ray', bd: 'blu_ray', BD: 'blu_ray', 藍光: 'blu_ray', 蓝光: 'blu_ray',
};

function findDate(text) {
  const direct = parseDateHead(String(text ?? '').trim());
  if (direct && /^\d{4}/.test(direct.value) && !/^(配信|DVD|藍光)/u.test(String(text).trim())) return direct;
  const hit = String(text).match(/(\d{4}\s*年\s*\d{1,2}\s*月(?:\s*\d{1,2}\s*日)?|\d{4}-\d{2}(?:-\d{2})?)/u);
  return hit ? parseDateHead(hit[0]) : null;
}

export function parseEditions(text) {
  const raw = String(text ?? '').trim();
  if (!raw || isNotFound(raw)) return [];
  const chunks = raw.split(/(?:[；;\n]+|(?=(?:配信|數位|DVD|藍光|蓝光|streaming|blu[-_ ]?ray|BD)\b))/iu)
    .map((item) => item.replace(/^[／/,，、]+|[／/,，、]+$/gu, '').trim()).filter(Boolean);
  const editions = [];
  for (const chunk of chunks) {
    const kindHit = chunk.match(/(配信|數位|数字|digital|streaming|DVD|blu[-_ ]?ray|bluray|blu_ray|BD|藍光|蓝光)/iu);
    const kind = kindHit ? EDITION_NAME[kindHit[1].toLowerCase()] ?? EDITION_NAME[kindHit[1]] : null;
    if (!kind) continue;
    const date = findDate(chunk);
    const minutes = parseMinutes(chunk);
    if (!date && minutes == null) continue;
    const edition = {edition: kind};
    if (date) edition.date = date.value;
    if (minutes != null) edition.minutes = minutes;
    editions.push(edition);
  }
  return editions;
}

export function parseIncludedIn(text) {
  const raw = String(text ?? '').trim();
  if (!raw || isNotFound(raw) || /^(?:無|沒有|尚未收錄)/u.test(raw)) return [];
  const codes = [...raw.toUpperCase().matchAll(/[A-Z]{1,8}\d{0,3}-?\d{2,5}[A-Z]{0,3}/g)].map((hit) => {
    const value = hit[0];
    return value.includes('-') ? value : value.replace(/([A-Z]+)(\d)/, '$1-$2');
  });
  return [...new Set(codes.filter(isCatalogCode))];
}

export function parseWorkTypes(text) {
  const raw = String(text ?? '');
  if (!raw || isNotFound(raw)) return [];
  const types = [];
  if (/精選|総集|總集|合輯|compilation/iu.test(raw)) types.push('compilation');
  if (/(?<![A-Za-z])VR(?![A-Za-z])|虛擬實境|仮想現実/u.test(raw)) types.push('vr');
  if (/單體|単体|standalone/iu.test(raw)) types.push('standalone');
  return types;
}

export function parseTags(text) {
  return String(text ?? '').split(/[、，,；;\/]+/u).map((item) => item.trim()).filter((item) => item && !isNotFound(item));
}

const NAME_PATTERNS = [
  /(?:明示)?(?:同一人)?(?:為|是)\s*([^\s，,；;。／/（(]+)/u,
  /歸[屬戶][：:為是]\s*([^\s，,；;。／/（(]+)/u,
  /(?:官方)?(?:日文)?署名[：:為是]\s*([^\s，,；;。／/（(]+)/u,
  /有(?:獨立官方署名證據)?[：:，,\s]+([^\s，,；;。／/（(]+)/u,
];
const BARE_NAME = /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}A-Za-z][\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}A-Za-z0-9・･.\s]{0,40}$/u;
const UNCREDITED = /^(?:無|沒有)(?:獨立)?(?:官方)?署名|^無獨立官方署名|^沒有獨立官方署名|^官方未列演員|^未列演員/u;
const ATTRIBUTION_SITE_TAIL = /(?:\s+|,|，)+((?:The\s+)?Idol\s+Base|日本女[優优](?:[資资]料[庫库]|数据库)|AV女優の名前特定wiki|품번SEARCH(?:\+\d+)?|\+\d+)(?:\s+.*)?$/giu;
const NOT_A_NAME = /保留日文藝名|找不到獨立中文|沒有中文名|無獨立中文|其餘找不到|原名保留/u;

// GPT rows marked 依規則排除 / 不列入 / 不收錄 (face comparison, unclear sources, excluded topics) must not be imported.
export function isExcludedByCollectionRule(text) {
  return /不列入|不收錄|依規則排除|依指定排除規則|依原批次排除|依指定題材排除|排除人臉|涉及原先指定排除|涉及匿名人物辨識/u.test(String(text ?? ''));
}

// Field-level omissions (do not skip the whole work): 依指定排除條件不列, 依題單內容限制排除.
export function isFieldOmittedByInstruction(text) {
  return /依指定排除條件不列|依題單內容限制排除|未收錄[，,].*限制排除/u.test(String(text ?? ''));
}

export function promoteOfficialSource(source) {
  const next = {...source, grade: resolveSourceGrade(source)};
  if (legacyGrade(next.url) === 'A') next.grade = 'A';
  return next;
}

export function isAttributionNote(text) {
  const raw = String(text ?? '').trim();
  if (!raw) return false;
  if (/(?:介紹文字|未獨立列名|但演員欄)/u.test(raw)) return true;
  if (/(?:^|[/／\s])(?:[A-Za-z0-9]+\s*)?另列\s*\S/u.test(raw) && !/介紹文字|未獨立列名|但演員欄/.test(raw)) return false;
  return /存在其他|辨識結果|未採用|未採計|人臉比對|刊載相同|同站|另有收錄|比對型|未計入|僅找到|羅馬拼音|部分一致|網站標為|未交代|認定依據|資料庫列出|其餘找不到|名單可能|不完整|其餘保留|官方使用此名|演員欄|兩人共演|記為未特定|尚不能確認|出演名單|加問號|來源為|出演者確定|屬部分|列出\d+人/u.test(raw);
}

export function looksLikePerformerName(text) {
  const raw = String(text ?? '').trim();
  if (!raw || isNotFound(raw) || isExcludedByCollectionRule(raw) || NOT_A_NAME.test(raw) || isAttributionNote(raw)) return false;
  if (/[0-9]/.test(raw) || /https?:|www\.|\.com/i.test(raw)) return false;
  if (/^[A-Z][A-Za-z.]+(?:\s+[A-Z][A-Za-z.]+){0,2}$/u.test(raw)) return true;
  if (/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(raw) && BARE_NAME.test(raw) && raw.length <= 20) return true;
  if (/^[\p{Script=Han}]{2,5}$/u.test(raw)) return true;
  return false;
}


export function isQuestionExcludedByRule(question) {
  return (question.rows ?? []).some((row) => [row.answer, row.variants].some((cell) => isExcludedByCollectionRule(cell)));
}

export function cleanAttributionName(text) {
  let raw = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (!raw || isNotFound(raw) || isExcludedByCollectionRule(raw) || NOT_A_NAME.test(raw)) return '';
  for (let i = 0; i < 3; i += 1) {
    const next = raw.replace(ATTRIBUTION_SITE_TAIL, '').trim();
    if (next === raw) break;
    raw = next;
  }
  const listed = raw.match(/(?:另列|又名|又作|中文另譯|另譯)[：:\s]*([^\s（(].*)$/u) ?? raw.match(/(?:中文資料)?另有\s*([^的，,；;]{2,12})的寫法/u);
  if (listed) raw = listed[1].trim();
  raw = raw.replace(/[（(][^）)]*[）)]/gu, '').trim().replace(/[，,；;]+$/u, '').trim();
  const names = raw.split(/[、，,]/u).map((item) => item.trim()).filter(Boolean);
  const ok = names.filter((item) => looksLikePerformerName(item) && !UNCREDITED.test(item));
  return ok.join('、');
}

export function extractPerformerName(text) {
  const raw = String(text ?? '').replace(/\s+/g, ' ').trim();
  for (const pattern of NAME_PATTERNS) {
    const hit = raw.match(pattern);
    if (hit && !/^(?:有|無|沒有|找不到|證據|獨立)/u.test(hit[1])) return hit[1].trim();
  }
  const stripped = raw.replace(/[（(][^）)]*[）)]/gu, '').trim();
  if (BARE_NAME.test(stripped) && !UNCREDITED.test(stripped) && !isNotFound(stripped) && stripped !== '有') return stripped;
  return '';
}

export function parseCreditAnswer(text) {
  const raw = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (!raw) return {kind: 'not_found'};
  const name = extractPerformerName(raw);
  if (UNCREDITED.test(raw) && !name) return {kind: 'uncredited', note: raw};
  if (isNotFound(raw)) return {kind: 'not_found'};
  const variantHit = raw.match(/又譯／另有說法[：:]\s*([^）);；]+)/u);
  const variants = variantHit ? variantHit[1].split(/[、，,]/u).map((item) => item.trim()).filter(Boolean) : [];
  if (name) {
    const note = raw.replace(name, '').replace(/又譯／另有說法[：:][^）);；]+/u, '')
      .replace(/^(?:有(?:獨立官方署名證據)?[：:，,\s]*)/u, '')
      .replace(/(?:明示)?(?:同一人)?(?:為|是)\s*/u, '').replace(/[（)）(、，,；;\s]+/gu, ' ').trim();
    return {kind: 'attributed', name, note, variants};
  }
  if (UNCREDITED.test(raw)) return {kind: 'uncredited', note: raw};
  return {kind: 'not_found'};
}

export function canBeAttributionPrimary(entry) {
  // One public source is enough for the name to be the main value (2026-12-07 owner rule).
  return Boolean(entry?.value) && Boolean(entry?.source_url);
}

export function hasOfficialCreditEvidence(entry) {
  return ['A', 'B'].includes(entry?.source_grade);
}

export function applyAttributionRule(entry) {
  if (canBeAttributionPrimary(entry)) {
    const next = {...entry};
    delete next.as_primary;
    return next;
  }
  return {...entry, as_primary: false};
}

export function shapeWorkValue(field, rawText) {
  const text = String(rawText ?? '').trim();
  if (field === 'dvd_runtime' || field === 'streaming_runtime') {
    const minutes = parseMinutes(text);
    if (minutes == null) return {value: '', note: text};
    return {value: minutes, note: text.replace(/.*?(\d+(?:\.\d+)?\s*(?:時間(?:\s*\d+\s*分)?|分鐘|分|min(?:utes?)?)|\d{2,4}).*/iu, '').trim()};
  }
  if (field === 'editions') {
    const editions = parseEditions(text);
    return {value: editions, note: editions.length ? '' : text};
  }
  if (field === 'included_in') {
    const codes = parseIncludedIn(text);
    return {value: codes.length === 1 ? codes[0] : codes, note: ''};
  }
  if (field === 'work_types') {
    const types = parseWorkTypes(text);
    return {value: types, note: ''};
  }
  if (field === 'tags') return {value: parseTags(text), note: ''};
  if (field === 'official_page' || field === 'fanza_page' || field === 'cover') {
    const url = cleanUrl(firstUrl(text) || text);
    const date = parseDateHead(text);
    return {value: url, note: date && date.value !== url ? date.rest : text.replace(url, '').trim(), verified_at: date?.value && /^\d{4}-\d{2}-\d{2}$/.test(date.value) ? date.value : undefined};
  }
  if (field === 'distribution_start' || field === 'official_release') {
    const date = parseDateHead(text);
    if (date) return {value: date.value, note: date.rest};
    return {value: '', note: text};
  }
  if (field === 'dvd_code' || field === 'fanza_code' || field === 'catalog_code') {
    const code = text.match(/[A-Za-z0-9][A-Za-z0-9_-]{2,}/u)?.[0] ?? text;
    if (field === 'fanza_code') return {value: code, note: ''};
    return {value: hyphenateCatalogCode(code), note: ''};
  }
  if (field === 'performers_ja' || field === 'performers_zh') {
    const cleaned = cleanAttributionName(text);
    return {value: cleaned, note: cleaned ? '' : text};
  }
  return shapeValue(field, text);
}

const hasContent = (value) => {
  if (value === undefined || value === null || value === '') return false;
  if (Array.isArray(value)) return value.length > 0;
  return true;
};

function joinNotes(...parts) {
  return [...new Set(parts.flat().flatMap((item) => String(item ?? '').split('；')).map((item) => item.trim()).filter((item) => item && !/找不到/u.test(item)))].join('；');
}

function toWorkEntry(field, shaped, notes, sources, verifiedAt) {
  const grade = allowedGrades.find((item) => sources.some((source) => source.grade === item)) ?? 'D';
  const source = sources.find((item) => item.grade === grade) ?? sources[0];
  const entry = {
    value: shaped.value,
    source_url: source.url,
    verified_at: shaped.verified_at && /^\d{4}-\d{2}-\d{2}$/.test(shaped.verified_at) ? shaped.verified_at : verifiedAt,
    source_grade: grade,
  };
  if (grade !== 'A') entry.attribution = PUBLIC_WEB_ATTRIBUTION;
  entry.agreement_count = Math.max(sources.length, 1);
  const note = joinNotes(shaped.note, notes, sources.length === 1 ? source.note : '');
  if (note) entry.note = note;
  return downgradeUnofficialPrivateFact(field, entry);
}

function toWorkVariant(field, shaped, notes, grade, source, verifiedAt) {
  const variant = {
    value: shaped.value, source_url: source.url, verified_at: verifiedAt, source_grade: grade, label: VARIANT_LABEL,
  };
  if (grade !== 'A') variant.attribution = PUBLIC_WEB_ATTRIBUTION;
  const note = joinNotes(shaped.note, notes);
  if (note) variant.note = note;
  return variant;
}

export function rowsToWorkFacts(question, verifiedAt, stats) {
  const facts = {};
  const add = (field, entry) => {
    if (!hasContent(entry.value) || !Object.hasOwn(workFields, field)) return;
    facts[field] ??= [];
    facts[field].push(ATTRIBUTION_FIELDS.has(field) ? applyAttributionRule(entry) : entry);
  };
  for (const row of question.rows) {
    const field = workFieldFromLabel(row.label);
    if (!field) continue;
    const parsed = parseAnswerCell(row.answer);
    if (!parsed) { stats.not_found += 1; continue; }
    if (isFieldOmittedByInstruction(parsed.primary.text) || isFieldOmittedByInstruction(row.answer)) {
      stats.rule_excluded += 1;
      continue;
    }
    const sources = parseSources(row.sources, parsed.primary.grades).map(promoteOfficialSource);
    if (!sources.length) { stats.no_source += 1; continue; }
    const agreement = Number.isFinite(Number(row.agreement)) ? Number(row.agreement) : 0;
    const applyAgreement = (entry) => {
      // Prefer the researcher-reported 一致家數; do not inflate it to the URL count.
      entry.agreement_count = agreement > 0 ? agreement : Math.max(entry.agreement_count ?? 0, sources.length, 1);
      return entry;
    };
    const blocked = (value, note = '') => {
      const text = `${typeof value === 'string' ? value : JSON.stringify(value)} ${note}`;
      // Plot words such as 結婚／感情 in an official synopsis are not private-life facts.
      const privateHit = row.newTable || ATTRIBUTION_FIELDS.has(field) || field === 'credit_evidence'
        ? PRIVATE_TEXT.test(text)
        : /本名|真名|真實姓名|實名|戶籍|住址|住所|電話|手機號|私人(?:帳號|IG|LINE)/u.test(text);
      if (privateHit) { stats.private_blocked += 1; return true; }
      if (minorTerms.test(text)) { stats.pending_review += 1; return true; }
      return false;
    };
    if (field === 'credit_evidence') {
      const credit = parseCreditAnswer(parsed.primary.text);
      if (credit.kind === 'not_found') { stats.not_found += 1; continue; }
      if (credit.kind === 'uncredited') {
        const entry = applyAgreement(toWorkEntry('credit_status', {value: 'uncredited', note: credit.note}, parsed.primary.notes, sources, verifiedAt));
        add('credit_status', entry);
        continue;
      }
      if (blocked(credit.name, credit.note)) continue;
      const entry = applyAgreement(toWorkEntry('performers_ja', {value: credit.name, note: credit.note}, parsed.primary.notes, sources, verifiedAt));
      const extra = [...(credit.variants ?? []), ...parsed.variants.map((item) => extractPerformerName(item.text) || item.text.trim()), ...String(row.variants ?? '').split(/[、，,；;]/u).map((item) => extractPerformerName(item) || item.trim()).filter((item) => item && item !== '無')];
      for (const other of extra) {
        if (!other || blocked(other) || other === credit.name) continue;
        const source = sources.at(-1);
        const variant = toWorkVariant('performers_ja', {value: other, note: ''}, [], source.grade, source, verifiedAt);
        entry.variants = [...(entry.variants ?? []), variant];
      }
      add('performers_ja', entry);
      if (hasOfficialCreditEvidence(entry)) {
        add('credit_status', applyAgreement(toWorkEntry('credit_status', {value: 'credited', note: ''}, [], sources, verifiedAt)));
      }
      continue;
    }
    let shaped = shapeWorkValue(field, parsed.primary.text);
    if ((field === 'official_page' || field === 'fanza_page' || field === 'cover') && !hasContent(shaped.value)) {
      const fallback = cleanUrl(sources[0]?.url ?? '');
      if (fallback) shaped = {...shaped, value: fallback};
    }
    const aliasChunks = [];
    if (ATTRIBUTION_FIELDS.has(field) && !hasContent(shaped.value)) {
      const chunks = String(parsed.primary.text).split(/[；;]/u).map((item) => item.trim()).filter((item) => item && !isNotFound(item));
      const named = chunks.map((item) => shapeWorkValue(field, item)).filter((item) => hasContent(item.value));
      if (named.length) {
        shaped = named[0];
        aliasChunks.push(...named.slice(1));
      }
    }
    if (!hasContent(shaped.value)) { stats.not_found += 1; continue; }
    const noteToCheck = row.newTable ? joinNotes(shaped.note, parsed.primary.notes, sources.map((source) => source.note)) : shaped.note;
    if (blocked(shaped.value, noteToCheck)) continue;
    const entry = applyAgreement(toWorkEntry(field, shaped, parsed.primary.notes, sources, verifiedAt));
    const variants = [];
    for (const item of aliasChunks) {
      if (blocked(item.value, item.note) || item.value === shaped.value) continue;
      const source = sources.at(-1);
      variants.push(toWorkVariant(field, item, item.note ? [item.note] : [], source.grade, source, verifiedAt));
    }
    const variantTexts = [...parsed.variants];
    const rawVariant = String(row.variants ?? '').trim();
    if (rawVariant && rawVariant !== '無') {
      for (const piece of rawVariant.split(/[、，,；;]/u).map((item) => item.trim()).filter((item) => item)) {
        if (ATTRIBUTION_FIELDS.has(field) && isAttributionNote(piece)) entry.note = joinNotes(entry.note, piece);
        else variantTexts.push({text: piece, notes: []});
      }
    }
    for (const item of variantTexts) {
      const itemShape = shapeWorkValue(field, item.text);
      if (row.newTable && isNotFound(itemShape.value)) continue;
      const variantNote = row.newTable ? joinNotes(itemShape.note, item.notes) : itemShape.note;
      if (!hasContent(itemShape.value) || blocked(itemShape.value, variantNote)) {
        if (ATTRIBUTION_FIELDS.has(field) && item.text && !isNotFound(item.text) && !isExcludedByCollectionRule(item.text)) {
          entry.note = joinNotes(entry.note, item.text);
        }
        continue;
      }
      const source = sources.at(-1);
      variants.push(toWorkVariant(field, itemShape, item.notes, source.grade, source, verifiedAt));
    }
    if (variants.length) entry.variants = variants;
    add(field, entry);
  }
  return facts;
}

export function mergeWorkFacts(existingFacts, incomingFacts, options) {
  const existing = structuredClone(existingFacts ?? {});
  const incoming = structuredClone(incomingFacts ?? {});
  for (const field of ATTRIBUTION_FIELDS) {
    const current = existing[field] ?? [];
    const remain = [];
    for (const item of incoming[field] ?? []) {
      const match = current.find((entry) => sameValue(entry.value, item.value));
      if (!match) { remain.push(item); continue; }
      const known = new Set([match.source_url, ...(match.also_sources ?? []).map((source) => source.source_url)]);
      if (!known.has(item.source_url)) {
        match.also_sources = [...(match.also_sources ?? []), {source_url: item.source_url, source_grade: item.source_grade, verified_at: item.verified_at}];
        match.agreement_count = (match.agreement_count ?? 1) + 1;
      }
      if (['A', 'B'].includes(item.source_grade) && !['A', 'B'].includes(match.source_grade)) {
        match.source_grade = item.source_grade;
        match.source_url = item.source_url;
        match.verified_at = item.verified_at;
        if (item.source_grade === 'A') delete match.attribution;
        else match.attribution = PUBLIC_WEB_ATTRIBUTION;
      }
      const promoted = applyAttributionRule(match);
      if (promoted.as_primary === false) match.as_primary = false;
      else delete match.as_primary;
      for (const variant of item.variants ?? []) {
        match.variants ??= [];
        if (!match.variants.some((entry) => sameValue(entry.value, variant.value)) && !sameValue(match.value, variant.value)) {
          match.variants.push(variant);
        }
      }
    }
    if (remain.length) incoming[field] = remain;
    else delete incoming[field];
    if (current.length) existing[field] = current;
  }
  const {facts, summary} = mergeFacts(existing, incoming, options);
  for (const field of ATTRIBUTION_FIELDS) {
    for (const entry of facts[field] ?? []) {
      const next = applyAttributionRule(entry);
      if (next.as_primary === false) entry.as_primary = false;
      else delete entry.as_primary;
    }
  }
  return {facts, summary};
}

const emptyStats = () => ({not_found: 0, no_source: 0, private_blocked: 0, minor_blocked: 0, pending_review: 0, protected_skipped: 0, rule_excluded: 0});

export function importWorkAnswers({markdown, root, verifiedAt, dryRun = false, questionType, questionMap,
  unresolved = [], questions = parseResearchAnswers(markdown, {root, questionType, questionMap, unresolved})}) {
  const workQuestions = questions.filter((question) => question.kind === 'work');
  const reports = [];
  const totals = {
    added: {A: 0, B: 0, C: 0, D: 0}, variant_added: {A: 0, B: 0, C: 0, D: 0},
    variants: 0, skipped: 0, preserved_a: 0, written: 0, ...emptyStats(),
  };
  for (const question of workQuestions) {
    const stats = emptyStats();
    const id = question.newTable ? hyphenateCatalogCode(question.id) : normalizeWorkId(question.id);
    if (isQuestionExcludedByRule(question)) {
      stats.rule_excluded += 1;
      for (const key of Object.keys(stats)) totals[key] += stats[key];
      reports.push({id, name: question.name, changed: false, skipped: 'rule_excluded', ...stats});
      continue;
    }
    if (protectedWork(id)) {
      stats.protected_skipped += 1;
      for (const key of Object.keys(stats)) totals[key] += stats[key];
      reports.push({id, name: question.name, changed: false, skipped: 'protected', ...stats});
      continue;
    }
    if (STUDENT_AGE_REVIEW_WORKS.has(id) || (question.newTable && question.rows.some((row) =>
      [row.answer, row.variants, ...parseSources(row.sources).map((source) => source.note)]
        .some((value) => minorTerms.test(value.normalize('NFKC')))))) {
      stats.pending_review += 1;
      for (const key of Object.keys(stats)) totals[key] += stats[key];
      reports.push({id, name: question.name, changed: false, skipped: 'pending_review', ...stats});
      continue;
    }
    const incoming = rowsToWorkFacts({...question, id}, verifiedAt, stats);
    const path = workPath(root, id);
    const existing = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {schema_version: 1, id, facts: {}};
    const merged = mergeWorkFacts(existing.facts, incoming, {newTable: question.newTable});
    const record = {schema_version: 1, id, facts: merged.facts};
    const changed = JSON.stringify(existing) !== JSON.stringify(record);
    if (Object.keys(record.facts).length) {
      const errors = validateSupplement(record, id, workFields);
      if (errors.length) throw new Error(`${id} failed validation: ${errors.join(', ')}`);
      if (changed && !dryRun) {
        mkdirSync(dirname(path), {recursive: true});
        writeFileSync(path, `${JSON.stringify(record, null, 2)}\n`);
      }
    }
    for (const grade of allowedGrades) {
      totals.added[grade] += merged.summary.added[grade];
      totals.variant_added[grade] += merged.summary.variant_added[grade];
    }
    for (const key of ['variants', 'skipped', 'preserved_a']) totals[key] += merged.summary[key];
    for (const key of Object.keys(stats)) totals[key] += stats[key];
    if (changed && Object.keys(record.facts).length) totals.written += 1;
    reports.push({id, name: question.name, path, changed, ...merged.summary, ...stats});
  }
  return {questions: workQuestions.length, totals, reports, ...(unresolved.length ? {unresolved} : {})};
}

export {normalizeComparable, sameValue, PUBLIC_WEB_ATTRIBUTION, VARIANT_LABEL};
