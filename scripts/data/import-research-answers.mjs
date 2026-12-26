import {mkdirSync, readFileSync, readdirSync, writeFileSync, existsSync} from 'node:fs';
import {basename, dirname, join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {
  PUBLIC_WEB_ATTRIBUTION, VARIANT_LABEL, allowedGrades, legacyGrade, minorTerms,
  performerFields, isOfficialPrivateFactSource, today, urlHost, validateSupplement,
} from './data-completeness-model.mjs';

export const PERFORMER_FIELD_LABELS = {
  '日文藝名': 'name_ja',
  '羅馬拼音': 'name_romaji',
  '官方中文主名': 'name_official_zh',
  '台灣市場中文主名': 'name_tw_market',
  '本站中文主名': 'name_site_translation',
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
  '罩杯': 'cup',
  '活動狀態': 'status',
  '引退／復出': 'status',
  '狀態日期': 'status_date',
  '專屬片商': 'exclusive_studio',
  '專屬片商變遷': 'exclusive_studio',
  '改名紀錄': 'name_change',
};

export const MEASUREMENT_FIELDS = new Set(['height_cm', 'bust_cm', 'waist_cm', 'hip_cm']);
export const PRIVATE_FACT_FIELDS = new Set(['birth_date', 'height_cm', 'bust_cm', 'waist_cm', 'hip_cm', 'cup']);
export const DATE_FIELDS = new Set(['birth_date', 'debut', 'status_date']);
const SINGLE_VALUE_FIELDS = new Set(['name_ja', 'name_romaji', 'name_official_zh', 'name_tw_market', 'agency', 'official_x', 'official_ig', 'official_blog']);
const VAGUE_DEBUT_WORK = /^[\w\s*＊]*(?:新人)?出道作(?:品)?$/u;

// Hosts that are never an official source, even if the answer labels them A.
const NON_OFFICIAL_HOSTS = /(^|\.)(wikipedia\.org|wikiwand\.com|fandom\.com|minnano-av\.com|celeb-db\.com|namaezukan\.com|av-deep-guide\.com|taxiu\.net|renwuhb\.com|ranking-hub\.net|sotwe\.com|twstalker\.com|teapawt\.net|avjoho\.com|anyahime\.com|eroge-maso\.com|japhub\.com|vocus\.cc|ensha-zukan\.com|uchuwiki\.com|tv-ranking\.com|joyu-lab\.jp|eecnn\.com|shuninnavi\.com|ldzdl\.com)$/i;
// Private-life text that must never be written (real names, contact, relationships, health).
export const PRIVATE_TEXT = /本名|真名|真實姓名|實名|戶籍|住址|住所|電話|手機號|私人(?:帳號|IG|LINE)|感情|交往|戀愛|戀情|已婚|結婚|離婚|懷孕|病史|疾病|生病/u;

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
  let text = String(raw).replace(/\\([.:/?#&=%_])/g, '$1').trim();
  text = text.replace(/[?&]utm_source=chatgpt\.com/ig, '').replace(/\?&/g, '?').replace(/[?&]$/g, '');
  text = text.replace(/[)）。，、]+$/u, '');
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

// ---- grade markers: （A）（A，備註）（B級）（TRE 活動官方用名，B級）（公開帳號，C級轉載證據） ----
const PAREN = /[（(]([^（）()]*)[）)]/gu;

export function extractMarkers(raw) {
  const grades = [];
  const notes = [];
  const text = String(raw ?? '').replace(PAREN, (whole, inner) => {
    const tokens = inner.split(/[，,、；;]/u).map((token) => token.trim()).filter(Boolean);
    const index = tokens.findIndex((token) => /^([ABCDS])(?:級.*)?$/u.test(token));
    if (index < 0) return whole;
    for (const token of tokens) {
      const hit = token.match(/^([ABCDS])(?:級(.*))?$/u);
      if (hit) {
        grades.push(hit[1]);
        if (hit[2]?.trim()) notes.push(hit[2].trim());
      } else notes.push(token);
    }
    return '';
  }).replace(/\s+/g, ' ').trim();
  return {text, grades, notes};
}

function pullMarkdownLink(part) {
  const mid = part.indexOf('](');
  if (mid < 0) return null;
  const start = part.lastIndexOf('[', mid);
  if (start < 0) return null;
  let depth = 1;
  let i = mid + 2;
  for (; i < part.length && depth > 0; i += 1) {
    if (part[i] === '(') depth += 1;
    else if (part[i] === ')') depth -= 1;
  }
  const label = part.slice(start + 1, mid).trim();
  const href = part.slice(mid + 2, i - 1).trim();
  return {label, href, rest: `${part.slice(0, start)} ${part.slice(i)}`};
}

const GRADE_ORDER = ['A', 'B', 'C', 'D'];
const lowestGrade = (grades) => grades.filter((grade) => GRADE_ORDER.includes(grade)).sort((a, b) => GRADE_ORDER.indexOf(b) - GRADE_ORDER.indexOf(a))[0] ?? null;

export function parseSources(cell, defaultGrades = null) {
  const text = String(cell ?? '').trim();
  if (!text || text === '無') return [];
  const defaults = Array.isArray(defaultGrades) ? defaultGrades : defaultGrades ? [defaultGrades] : [];
  const parts = text.split(/[；;]/u).map((part) => part.trim()).filter(Boolean);
  return parts.flatMap((part, partIndex) => {
    let url = '';
    let rest = part;
    const link = pullMarkdownLink(part);
    if (link) {
      url = cleanUrl(unescapeMarkdown(/^https?:/i.test(link.label) ? link.label : link.href).replace(/\\&/g, '&'));
      rest = link.rest;
    }
    const markers = extractMarkers(rest);
    if (!url) {
      const plain = markers.text.match(/https?\\?:\\?\/\/\S+/i);
      const token = plain ? plain[0] : markers.text.split(/\s+/)[0];
      url = cleanUrl(token);
    }
    if (!url) return [];
    // A per-source marker wins; otherwise a grade list that matches the source count applies in order,
    // and any other list falls back to its most conservative (lowest) grade.
    const fallback = defaults.length === parts.length ? defaults[partIndex] : lowestGrade(defaults);
    const grade = markers.grades[0] ?? fallback ?? null;
    if (grade === 'S') return [];
    return [{url, grade, note: markers.notes.join('，')}];
  });
}

export function resolveSourceGrade(source) {
  let grade = source.grade ?? legacyGrade(source.url) ?? 'D';
  if (!allowedGrades.includes(grade)) grade = 'D';
  if (grade === 'A' && NON_OFFICIAL_HOSTS.test(urlHost(source.url))) grade = 'C';
  return grade;
}

export function isNotFound(value) {
  const text = String(value ?? '').trim();
  return !text || /^(?:無|找不到|未找到|查無資料|現任專屬找不到)/u.test(text);
}

const VARIANT_CUT = /[；;]\s*(?:又寫|又譯|又作|異說|另說|另有\s*(?:\d{4}\s*年)?\s*(?:說法|舊資料記載|記載|寫法)[：:]?|另有[^：:；;（）()]{0,12}[：:])\s*/u;

function splitOutsideParens(text, separator) {
  const parts = [];
  let depth = 0;
  let current = '';
  for (const char of text) {
    if ('（('.includes(char)) depth += 1;
    else if ('）)'.includes(char)) depth = Math.max(0, depth - 1);
    if (char === separator && depth === 0) {
      parts.push(current);
      current = '';
    } else current += char;
  }
  parts.push(current);
  return parts;
}

export function parseAnswerCell(cell) {
  let text = unescapeMarkdown(String(cell ?? '')).replace(/\*\*/g, '').trim();
  text = text.replace(/^['’‘]+(?=[@\w])/u, '');
  if (isNotFound(text)) return null;
  text = text.replace(/[；;]?\s*現(?:任|行)[^；;]{0,12}找不到/gu, '').replace(/^[；;\s]+/u, '').trim();
  if (isNotFound(text)) return null;
  const [primaryRaw, ...variantRaws] = text.split(VARIANT_CUT);
  const shape = (raw) => {
    const marked = extractMarkers(raw);
    return {
      text: marked.text.replace(/^['’‘]+(?=[@\w])/u, '').replace(/^[：:；;，、\s]+|[；;，、\s]+$/gu, ''),
      grades: marked.grades,
      grade: marked.grades[0] ?? null,
      notes: marked.notes,
    };
  };
  const primary = shape(primaryRaw);
  if (!primary.text || isNotFound(primary.text)) return null;
  const variants = variantRaws.flatMap((raw) => splitOutsideParens(raw, '、').map((item) => item.trim()).filter(Boolean).map(shape))
    .filter((item) => item.text && !isNotFound(item.text));
  if (!primary.grades.length) {
    const inherited = variants.find((item) => item.grades.length)?.grades ?? [];
    primary.grades = inherited;
    primary.grade = inherited[0] ?? null;
  }
  for (const item of variants) {
    if (!item.grades.length) { item.grades = primary.grades; item.grade = primary.grade; }
  }
  return {primary, variants};
}

export function normalizeComparable(value) {
  if (Array.isArray(value)) return `[${value.map(normalizeComparable).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((key) => `${key}:${normalizeComparable(value[key])}`).join(',')}}`;
  }
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  const text = String(value ?? '').normalize('NFKC').replace(/\s+/g, '').replace(/厘米|公分/g, 'cm').trim();
  const measured = text.match(/^(\d+(?:\.\d+)?)(?:cm)?$/i);
  if (measured) return String(Number(measured[1]));
  return text.toLowerCase();
}

export function sameValue(left, right) {
  return normalizeComparable(left) === normalizeComparable(right) && normalizeComparable(left) !== '';
}

const pad = (number) => String(number).padStart(2, '0');

const cleanDateRest = (rest) => rest.replace(/[（(]/g, ' ').replace(/[）)]/g, '')
  .replace(/\s+/g, ' ').replace(/^[\s，,；;、。:：]+|[\s，,；;、。]+$/gu, '');

export function parseDateHead(text) {
  const value = String(text ?? '').normalize('NFKC').trim();
  const forms = [
    [/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/u, (m) => `${m[1]}-${pad(m[2])}-${pad(m[3])}`],
    [/^(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日?/u, (m) => `${m[1]}-${pad(m[2])}-${pad(m[3])}`],
    [/^(\d{4})[-/.](\d{1,2})(?![\d-])/u, (m) => `${m[1]}-${pad(m[2])}`],
    [/^(\d{4})\s*年\s*(\d{1,2})\s*月/u, (m) => `${m[1]}-${pad(m[2])}`],
    [/^(\d{4})\s*年?(?!\d)/u, (m) => m[1]],
    [/^(\d{1,2})\s*月\s*(\d{1,2})\s*日?/u, (m) => `${Number(m[1])}月${Number(m[2])}日`],
    [/^(\d{1,2})-(\d{1,2})(?![\d-])/u, (m) => `${Number(m[1])}月${Number(m[2])}日`],
  ];
  for (const [pattern, build] of forms) {
    const hit = value.match(pattern);
    if (hit) return {value: build(hit), rest: cleanDateRest(value.slice(hit[0].length))};
  }
  return null;
}

export function shapeValue(field, rawText) {
  const text = String(rawText ?? '').trim();
  if (MEASUREMENT_FIELDS.has(field)) {
    const hit = text.normalize('NFKC').match(/^約?\s*(\d+(?:\.\d+)?)\s*(?:cm|公分|厘米)?\s*(.*)$/iu);
    if (hit) return {value: Number(hit[1]), note: hit[2].replace(/^[／/（(，,\s]+|[）)\s]+$/gu, '')};
  }
  if (DATE_FIELDS.has(field)) {
    const date = parseDateHead(text);
    if (date) return {value: date.value, note: date.rest};
  }
  const trailing = text.match(/^(.*\S)\s*[（(]([^（）()]{1,60})[）)]\s*$/u);
  if (trailing) return {value: trailing[1].trim(), note: trailing[2].trim()};
  return {value: text, note: ''};
}

export function coerceValue(field, raw) {
  return shapeValue(field, raw).value;
}

function bestGrade(grades) {
  for (const grade of allowedGrades) if (grades.includes(grade)) return grade;
  return 'D';
}

const joinNotes = (...parts) => [...new Set(parts.flat().flatMap((item) => String(item ?? '').split('；')).map((item) => item.trim()).filter((item) => item && !/找不到/u.test(item)))].join('；');

function toEntry(field, shaped, notes, resolved, verifiedAt) {
  const grade = bestGrade(resolved.map((item) => item.grade));
  const source = resolved.find((item) => item.grade === grade) ?? resolved[0];
  const entry = {
    value: shaped.value,
    source_url: source.url,
    verified_at: verifiedAt,
    source_grade: grade,
  };
  if (grade !== 'A') entry.attribution = PUBLIC_WEB_ATTRIBUTION;
  if (resolved.length > 1) entry.agreement_count = resolved.length;
  const note = joinNotes(shaped.note, notes, resolved.length === 1 ? source.note : '');
  if (note) entry.note = note;
  return downgradeUnofficialPrivateFact(field, entry);
}

function toVariant(field, shaped, notes, grade, source, verifiedAt) {
  const variant = {
    value: shaped.value,
    source_url: source.url,
    verified_at: verifiedAt,
    source_grade: grade,
    label: VARIANT_LABEL,
  };
  if (grade !== 'A') variant.attribution = PUBLIC_WEB_ATTRIBUTION;
  const note = joinNotes(shaped.note, notes);
  if (note) variant.note = note;
  return downgradeUnofficialPrivateFact(field, variant);
}

export function ageUnder18(field, value, today = '2026-12-07') {
  if (field !== 'birth_date' || !/^\d{4}(-\d{2}(-\d{2})?)?$/.test(String(value))) return false;
  const [y, m = '12', d = '28'] = String(value).split('-');
  const birthday = new Date(Number(y) + 18, Number(m) - 1, Number(d));
  return birthday > new Date(`${today}T00:00:00`);
}

const emptyStats = () => ({not_found: 0, no_source: 0, private_blocked: 0, minor_blocked: 0});

export function parseQuestionHeader(raw) {
  const text = String(raw ?? '').replace(/\*\*/g, '').trim();
  const withId = text.match(/^(.*?)\s*[（(]([^）)]+)[）)]\s*$/u);
  const title = (withId ? withId[1] : text).trim();
  const inside = withId ? withId[2].trim() : '';
  const actor = inside.match(/^(?:cc18[.:-]?tv[.:-]?actor[.:-]?)?(\d+)$/i)
    ?? title.match(/cc18[.:-]?tv[.:-]?actor[.:-]?(\d+)\b/i);
  if (actor) {
    return {
      kind: 'performer',
      name: title.replace(/cc18[.:-]?tv[.:-]?actor[.:-]?\d+\b/ig, '').trim() || title,
      source_actor_id: `cc18.tv:actor:${actor[1]}`,
      id: `cc18-tv-actor-${actor[1]}`,
    };
  }
  const catalog = /^[A-Za-z]{1,8}\d{0,3}-?\d{2,5}[A-Za-z]{0,3}$/u;
  const code = [inside, title].map((value) => String(value).trim().toUpperCase().replace(/—/g, '-')).find((value) => catalog.test(value));
  if (code) return {kind: 'work', name: title, id: code};
  return null;
}

export function splitAnswerCells(line) {
  const text = String(line ?? '');
  if (/^\s*\|/.test(text)) return text.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map((cell) => cell.trim());
  if (text.includes('\t')) return text.split('\t').map((cell) => cell.trim());
  if (text.includes('｜')) return text.split('｜').map((cell) => cell.trim());
  return null;
}

const WIDE_COLUMNS = {
  '題號': 'number', '番號': 'catalog', '女優日文名': 'nameJa', '女優中文名': 'nameZh',
  '來源網址': 'sources', '一致家數': 'agreement', '另有說法': 'variants', '答案': 'answer',
  '番號或女優日文名': 'subject', '中文名': 'displayName',
};
const WORK_QUESTION_LABELS = new Map([['series', '系列'], ['director', '導演']]);
const QUESTION_TYPES = ['debut', 'timeline', 'series', 'director'];

function inferQuestionType(file) {
  const stem = basename(file);
  const match = stem.match(/(?:^|[^a-z0-9])(?:batch|synth)[-_ ]?(2[0-3])(?=[^0-9]|$)/i);
  return match ? QUESTION_TYPES[Number(match[1]) - 20]
    : QUESTION_TYPES.find((type) => new RegExp(`(?:^|[-_.])${type}(?:[-_.]|$)`, 'i').test(stem));
}

function readOptionalJson(path) {
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/u, '')) : {};
}

function performerNameLookup(root) {
  const index = new Map();
  const keyOf = (name) => name.normalize('NFC').replace(/\s+/gu, '');
  const add = (id, names) => {
    if (!/^cc18-tv-actor-\d+$/.test(id)) return;
    for (const name of names.flat()) {
      if (typeof name !== 'string' || isNotFound(name)) continue;
      const key = keyOf(name);
      if (!index.has(key)) index.set(key, new Set());
      index.get(key).add(id);
    }
  };
  for (const entry of readOptionalJson(join(root, 'data', 'search-index-v1.json')).performers ?? []) {
    add(parseQuestionHeader(entry.stable_actor_id)?.id, [entry.name_ja, entry.source_name, entry.display_name,
      entry.display_name_zh_tw, entry.searchable_aliases ?? []]);
  }
  const dir = dirname(performerPath(root, '_'));
  const fields = ['name_ja', 'name_official_zh', 'name_tw_market', 'name_site_translation', 'aliases'];
  if (existsSync(dir)) {
    for (const file of readdirSync(dir).filter((file) => /^cc18-tv-actor-\d+\.json$/.test(file))) {
      const {facts} = readOptionalJson(join(dir, file));
      add(basename(file, '.json'), fields.flatMap((field) => (facts?.[field] ?? []).map((entry) => entry.value)));
    }
  }
  return (...names) => {
    const hits = new Set(names.flatMap((name) => [...(index.get(keyOf(name)) ?? [])]));
    return hits.size === 1 ? [...hits][0] : undefined;
  };
}

function isTableRule(cells) {
  return cells.every((cell) => !cell || /^[-:─\s]+$/u.test(cell));
}

function isWideDataRow(cells) {
  if (cells.length < 5 || /^(?:題號|答案|來源網址)$/u.test(cells[0])) return false;
  const catalog = String(cells[1] ?? '').trim().toUpperCase().replace(/—/g, '-');
  return /^\d+$/u.test(String(cells[0]).trim()) && /^[A-Za-z]{1,8}\d{0,3}-?\d{2,5}[A-Za-z]{0,3}$/u.test(catalog);
}

export function parseResearchAnswers(markdown, {root = process.cwd(), questionType, questionMap, unresolved = []} = {}) {
  const questions = [];
  const newQuestions = new Map();
  let findPerformer;
  let current = null;
  let wideKeys = null;
  let newKeys = null;
  const header = /^\s*(?:#+\s*)?(?:\*\*)?題\s*(\d+)\s*[｜|]\s*(.+?)\s*(?:\*\*)?\s*$/u;
  const groupedHeader = /^\s*(?:第\s*)?(\d+)\s*題\s*[：:]\s*(.+?)\s*$/u;
  const flushNew = (cells) => {
    const pick = (name) => (cells[newKeys.indexOf(name)] ?? '').replace(/\*\*/g, '').trim();
    const numbered = pick('number').match(/^(\d+)(?:\s*[-－]\s*(.+))?$/u);
    if (!numbered) return;
    const number = Number(numbered[1]);
    const subject = pick('subject');
    const nameZh = pick('displayName');
    const parsed = parseQuestionHeader(subject);
    const kind = parsed?.kind === 'work' ? 'work' : 'performer';
    const label = numbered[2]?.trim().replace(/\//g, '／') || (kind === 'work' ? WORK_QUESTION_LABELS.get(questionType) : undefined);
    const mapped = questionMap?.questions?.[number]?.id;
    let id = parsed?.id;
    if (!id) {
      id = /^cc18-tv-actor-\d+$/.test(mapped) ? mapped : undefined;
      if (!id) {
        findPerformer ??= performerNameLookup(root);
        id = findPerformer(subject, nameZh);
      }
    }
    if (!id || !label || !(kind === 'work' ? ['系列', '導演'].includes(label) : Object.hasOwn(PERFORMER_FIELD_LABELS, label))) {
      unresolved.push({number, subject, nameZh, label, reason: id ? 'unknown_field' : 'performer_id'});
      return;
    }
    const key = `${kind}:${id}`;
    if (!newQuestions.has(key)) {
      const question = {number, kind, id, name: parsed?.name || subject, rows: [], newTable: true};
      newQuestions.set(key, question);
      questions.push(question);
    }
    newQuestions.get(key).rows.push({number, label, answer: pick('answer'), sources: pick('sources'),
      agreement: pick('agreement'), variants: pick('variants'), newTable: true});
  };
  const flushWide = (cells, keys) => {
    const pick = (name) => {
      const index = keys.indexOf(name);
      return index >= 0 ? (cells[index] ?? '') : '';
    };
    const catalog = String(pick('catalog') || '').trim().toUpperCase().replace(/—/g, '-');
    const parsed = parseQuestionHeader(catalog || pick('number'));
    if (!parsed || parsed.kind !== 'work') return;
    const number = Number(pick('number')) || (current?.number ?? questions.length + 1);
    current = {number, ...parsed, rows: []};
    questions.push(current);
    const sources = pick('sources');
    const agreement = pick('agreement');
    const variants = pick('variants');
    const ja = pick('nameJa');
    const zh = pick('nameZh');
    if (ja) current.rows.push({number, label: '女優日文名', answer: ja, sources, agreement, variants});
    if (zh) current.rows.push({number, label: '女優中文名', answer: zh, sources, agreement, variants});
  };
  for (const line of String(markdown).split(/\r?\n/)) {
    const head = line.match(header) || line.match(groupedHeader);
    if (head) {
      const parsed = parseQuestionHeader(head[2]);
      if (!parsed) continue;
      current = {number: Number(head[1]), ...parsed, rows: []};
      questions.push(current);
      wideKeys = null;
      newKeys = null;
      continue;
    }
    const cells = splitAnswerCells(line);
    if (!cells || cells.length < 3 || isTableRule(cells)) continue;
    const keys = cells.map((cell) => WIDE_COLUMNS[cell.replace(/[\s*]/g, '')] ?? null);
    if (['number', 'subject', 'displayName', 'answer'].every((key) => keys.includes(key))) {
      newKeys = keys;
      wideKeys = null;
      continue;
    }
    if (keys.includes('nameJa') && (keys.includes('catalog') || keys.includes('nameZh'))) {
      wideKeys = keys;
      newKeys = null;
      continue;
    }
    if (newKeys) {
      flushNew(cells);
      continue;
    }
    if (wideKeys && (isWideDataRow(cells) || (wideKeys.includes('nameJa') && cells.length >= wideKeys.length - 1))) {
      flushWide(cells, wideKeys);
      continue;
    }
    if (isWideDataRow(cells)) {
      flushWide(cells, ['number', 'catalog', 'nameJa', 'nameZh', 'sources', 'agreement', 'variants']);
      continue;
    }
    if (!current) continue;
    const label = cells[0].match(/^(\d+)-(.+)$/u);
    if (!label) continue;
    current.rows.push({
      number: Number(label[1]),
      label: label[2].trim(),
      answer: cells[1],
      sources: cells[2],
      agreement: cells[3] ?? '',
      variants: cells[4] ?? '',
    });
  }
  return questions;
}

export function rowsToIncomingFacts(question, verifiedAt, stats = emptyStats()) {
  const facts = {};
  for (const row of question.rows) {
    const field = PERFORMER_FIELD_LABELS[row.label];
    if (!field) continue;
    const parsed = parseAnswerCell(row.answer);
    if (!parsed) { stats.not_found += 1; continue; }
    if (row.newTable && !isNotFound(row.variants)) {
      const other = parseAnswerCell(row.variants);
      if (other) parsed.variants.push(other.primary, ...other.variants);
    }
    const sources = parseSources(row.sources, parsed.primary.grades).map((source) => ({...source, grade: resolveSourceGrade(source)}));
    if (!sources.length) { stats.no_source += 1; continue; }
    const variantLike = (source) => /舊值|異說|舊資料/.test(source.note || '');
    const official = sources.filter((source) => source.grade === 'A' && !variantLike(source));
    const rest = sources.filter((source) => !official.includes(source) && !variantLike(source));
    const variantSources = sources.filter(variantLike);
    const primarySources = official.length ? official : rest.length ? rest : sources;
    let primaryText = parsed.primary.text;
    const extraNotes = [];
    if (SINGLE_VALUE_FIELDS.has(field)) {
      const [head, ...tail] = splitOutsideParens(primaryText, '；');
      primaryText = head.trim();
      extraNotes.push(...tail.map((item) => item.trim()).filter(Boolean));
    }
    const shaped = shapeValue(field, primaryText);
    if (field === 'debut_work' && VAGUE_DEBUT_WORK.test(shaped.value)) { stats.not_found += 1; continue; }
    if (extraNotes.length) shaped.note = joinNotes(shaped.note, extraNotes);
    const textToCheck = `${shaped.value} ${shaped.note} ${parsed.primary.notes.join(' ')}`;
    const checkedText = row.newTable ? `${textToCheck} ${primarySources.map((source) => source.note).join(' ')}` : textToCheck;
    if (PRIVATE_TEXT.test(checkedText)) { stats.private_blocked += 1; continue; }
    if (minorTerms.test(checkedText.normalize('NFKC')) || ageUnder18(field, shaped.value)) { stats.minor_blocked += 1; continue; }
    let statusDate;
    if (row.newTable && row.label === '引退／復出') {
      const leading = parseDateHead(primaryText);
      const trailing = parseDateHead(shaped.note);
      if (leading?.rest) {
        statusDate = leading.value;
        shaped.value = leading.rest;
        shaped.note = '';
      } else if (trailing && !trailing.rest) {
        statusDate = trailing.value;
        shaped.note = '';
      }
    }
    const buildEntry = (key, value) => {
      const entry = toEntry(key, value, parsed.primary.notes, primarySources, verifiedAt);
      const agreement = Number(row.agreement);
      if (Number.isInteger(agreement) && agreement > 0 && (row.newTable || !entry.agreement_count)) entry.agreement_count = agreement;
      return entry;
    };
    const entry = buildEntry(field, shaped);
    const variants = [];
    parsed.variants.forEach((item, index) => {
      const source = variantSources[index] || variantSources[0] || primarySources.at(-1);
      const itemShape = shapeValue(field, item.text.replace(/^舊資料\s*/u, ''));
      const itemText = row.newTable ? `${itemShape.value} ${itemShape.note} ${item.notes.join(' ')}` : itemShape.value;
      if (PRIVATE_TEXT.test(`${itemText} ${itemShape.note}`)) { stats.private_blocked += 1; return; }
      if (minorTerms.test(row.newTable ? itemText.normalize('NFKC') : itemText)) {
        stats[row.newTable ? 'minor_blocked' : 'private_blocked'] += 1;
        return;
      }
      const grade = allowedGrades.includes(item.grade) && !(item.grade === 'A' && NON_OFFICIAL_HOSTS.test(urlHost(source.url))) ? item.grade : source.grade;
      variants.push(toVariant(field, itemShape, item.notes, grade, source, verifiedAt));
    });
    if (variants.length) entry.variants = uniqueVariants(variants);
    facts[field] ??= [];
    facts[field].push(entry);
    if (statusDate) {
      facts.status_date ??= [];
      facts.status_date.push(buildEntry('status_date', {value: statusDate, note: ''}));
    }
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
  if (sameValue(entry.value, variant.value)) return 'skipped_same';
  if (entry.variants?.some((item) => sameValue(item.value, variant.value))) return 'skipped_same';
  entry.variants ??= [];
  entry.variants.push(variant);
  return 'variant';
}

function factAsVariant({value, source_url, verified_at, source_grade, note, agreement_count}, keepAgreement) {
  return {value, source_url, verified_at, source_grade, label: VARIANT_LABEL,
    ...(source_grade !== 'A' ? {attribution: PUBLIC_WEB_ATTRIBUTION} : {}),
    ...(note ? {note} : {}),
    ...(keepAgreement && agreement_count ? {agreement_count} : {}),
  };
}

function comparePrimary(left, right) {
  return Number(right.source_grade === 'A') - Number(left.source_grade === 'A')
    || (right.agreement_count ?? 1) - (left.agreement_count ?? 1)
    || allowedGrades.indexOf(left.source_grade) - allowedGrades.indexOf(right.source_grade);
}

export function mergeFacts(existingFacts, incomingFacts, {newTable = false} = {}) {
  const facts = structuredClone(existingFacts ?? {});
  const summary = {added: {A: 0, B: 0, C: 0, D: 0}, variant_added: {A: 0, B: 0, C: 0, D: 0}, variants: 0, skipped: 0, preserved_a: 0};
  for (const [field, incomingList] of Object.entries(incomingFacts)) {
    facts[field] ??= [];
    for (const incoming of incomingList) {
      const current = facts[field];
      const official = existingA(current);
      const matching = official.find((entry) => sameValue(entry.value, incoming.value))
        ?? (!official.length ? current.find((entry) => sameValue(entry.value, incoming.value) && entry.source_grade === incoming.source_grade) : undefined);
      if (matching && !newTable) {
        summary.skipped += 1;
        continue;
      }
      const addVariant = (target, variant) => {
        if (pushUniqueVariant(target, variant) !== 'variant') return false;
        summary.variants += 1;
        summary.variant_added[variant.source_grade] += 1;
        return true;
      };
      if (newTable && !official.length && current.length && !matching) {
        const primary = [...current, incoming].sort(comparePrimary)[0];
        for (const other of [...current, incoming]) {
          if (other === primary) continue;
          addVariant(primary, factAsVariant(other, true));
          for (const variant of other.variants ?? []) addVariant(primary, variant);
        }
        if (primary === incoming) summary.added[incoming.source_grade] += 1;
        facts[field] = [primary];
        continue;
      }
      const target = matching ?? official[0];
      if (target) {
        if (matching) summary.skipped += 1;
        else {
          if (addVariant(target, factAsVariant(incoming, newTable))) summary.preserved_a += 1;
          else summary.skipped += 1;
        }
        for (const variant of incoming.variants ?? []) addVariant(target, variant);
        continue;
      }
      current.push(incoming);
      summary.added[incoming.source_grade] += 1;
      for (const variant of incoming.variants ?? []) {
        summary.variants += 1;
        summary.variant_added[variant.source_grade] += 1;
      }
    }
    if (!facts[field].length) delete facts[field];
  }
  return {facts, summary};
}

export function performerPath(root, id) {
  return join(root, 'data', 'performer-profiles-extra', `${id}.json`);
}

export function importPerformerAnswers({markdown, root, verifiedAt, dryRun = false, questionType, questionMap,
  unresolved = [], questions = parseResearchAnswers(markdown, {root, questionType, questionMap, unresolved})}) {
  const reports = [];
  const totals = {
    added: {A: 0, B: 0, C: 0, D: 0}, variant_added: {A: 0, B: 0, C: 0, D: 0},
    variants: 0, skipped: 0, preserved_a: 0, written: 0, ...emptyStats(),
  };
  for (const question of questions) {
    if ((question.kind ?? 'performer') !== 'performer') continue;
    const stats = emptyStats();
    const incoming = rowsToIncomingFacts(question, verifiedAt, stats);
    const path = performerPath(root, question.id);
    const existing = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {schema_version: 1, id: question.id, facts: {}};
    const merged = mergeFacts(existing.facts, incoming, {newTable: question.newTable});
    const record = {schema_version: 1, id: question.id, facts: merged.facts};
    const changed = JSON.stringify(existing) !== JSON.stringify(record);
    if (Object.keys(record.facts).length) {
      const errors = validateSupplement(record, question.id, performerFields);
      if (errors.length) throw new Error(`${question.id} failed validation: ${errors.join(', ')}`);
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
    reports.push({id: question.id, name: question.name, path, changed, ...merged.summary, ...stats});
  }
  return {questions: questions.length, totals, reports, ...(unresolved.length ? {unresolved} : {})};
}

async function runCli() {
  const answers = process.argv.filter((item) => item.startsWith('--answers=')).flatMap((item) => item.slice(10).split(',')).filter(Boolean);
  const root = resolve(arg('root', process.cwd()));
  const verifiedAt = arg('verified-at');
  const kind = arg('kind');
  const explicitType = arg('question-type');
  const mapFile = arg('map');
  const dryRun = process.argv.includes('--dry-run');
  if (!answers.length) {
    console.error('用法: node scripts/data/import-research-answers.mjs --answers=<答案檔>[,<答案檔>...] [--root=.] [--verified-at=YYYY-MM-DD] [--kind=performer|work] [--question-type=debut|timeline|series|director] [--map=<對照檔>] [--dry-run]');
    process.exit(2);
  }
  if (kind !== null && kind !== 'performer' && kind !== 'work') {
    console.error(`尚未支援 kind=${kind}，目前可匯入女優資料（--kind=performer）或作品資料（--kind=work）`);
    process.exit(2);
  }
  if (explicitType !== null && !QUESTION_TYPES.includes(explicitType)) {
    console.error(`尚未支援 question-type=${explicitType}`);
    process.exit(2);
  }
  const questionMap = mapFile === null ? undefined : JSON.parse(readFileSync(mapFile, 'utf8').replace(/^\uFEFF/u, ''));
  const batches = [];
  for (const file of answers) {
    const questionType = explicitType ?? inferQuestionType(file);
    const unresolved = [];
    const questions = parseResearchAnswers(readFileSync(file, 'utf8'), {root, questionType, questionMap, unresolved});
    const options = {questions, root, verifiedAt: verifiedAt ?? (questions.some((question) => question.newTable) ? today() : '2026-12-07'), dryRun};
    if (kind === 'work' || (!kind && questions.some((question) => question.kind === 'work' && question.newTable))) {
      const {importWorkAnswers} = await import('./import-work-answers.mjs');
      if (kind === 'work') {
        batches.push({file, ...importWorkAnswers(options), ...(unresolved.length ? {unresolved} : {})});
        continue;
      }
      batches.push({file,
        performer: importPerformerAnswers({...options, questions: questions.filter((question) => question.kind === 'performer')}),
        work: importWorkAnswers(options), unresolved,
      });
      continue;
    }
    batches.push({file, ...importPerformerAnswers({...options, unresolved})});
  }
  console.log(JSON.stringify(answers.length === 1 ? batches[0] : {batches}, null, 2));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  runCli().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
