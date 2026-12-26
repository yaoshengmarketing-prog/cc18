import {readFile, readdir} from 'node:fs/promises';
import {join} from 'node:path';

export const OFFICIAL_SOURCE_LABEL = '官方資料';
export const PUBLIC_WEB_SOURCE_LABEL = '網路公開資料整理';
export const VARIANT_HEADING = '又譯／另有說法';
export const EXTERNAL_LINK_REL = 'nofollow noopener';

const GRADE_RANK = {A: 0, B: 1, C: 2, D: 3};
const BLOG_HOSTS = /(^|\.)(ameblo\.jp|blog\.livedoor\.jp|livedoor\.blog|blog\.fc2\.com|fc2\.com|hatenablog\.com|note\.com|blogspot\.com|lineblog\.me|ameba\.jp)$/i;

const text = (value) => String(value ?? '').normalize('NFKC').replace(/\s+/g, '').toLowerCase();
const hostOf = (url) => { try { return new URL(url).hostname; } catch { return ''; } };
const isHttp = (url) => { try { return /^https?:$/.test(new URL(url).protocol); } catch { return false; } };

export function formatDateValue(value) {
  const raw = String(value ?? '').trim();
  let hit = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/u);
  if (hit) return `${hit[1]}年${Number(hit[2])}月${Number(hit[3])}日`;
  hit = raw.match(/^(\d{2})-(\d{2})$/u);
  if (hit) return `${Number(hit[1])}月${Number(hit[2])}日`;
  hit = raw.match(/^(\d{4})-(\d{2})$/u);
  if (hit) return `${hit[1]}年${Number(hit[2])}月`;
  hit = raw.match(/^(\d{4})$/u);
  if (hit) return `${hit[1]}年`;
  return raw;
}

export function isUnder18(birthDate, today = new Date()) {
  const hit = String(birthDate ?? '').match(/^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/u);
  if (!hit) return false;
  const birthday = new Date(Number(hit[1]) + 18, Number(hit[2] ?? 12) - 1, Number(hit[3] ?? 28));
  return birthday > today;
}

export const sourceInfo = (entry) => {
  const official = entry.source_grade === 'A';
  const verified = entry.verified_at ? `核對日 ${entry.verified_at}` : '';
  return {
    label: [official ? OFFICIAL_SOURCE_LABEL : PUBLIC_WEB_SOURCE_LABEL, Number(entry.agreement_count) > 0 ? `${Number(entry.agreement_count)} 家` : ''].filter(Boolean).join('・'),
    official,
    url: entry.source_url,
    title: [hostOf(entry.source_url), verified].filter(Boolean).join('・'),
    note: typeof entry.note === 'string' ? entry.note : '',
  };
};

const usable = (entry) => entry && entry.value !== undefined && entry.value !== null && entry.value !== ''
  && isHttp(entry.source_url) && ['A', 'B', 'C', 'D'].includes(entry.source_grade);

export function choosePrimary(entries = []) {
  const list = entries.filter(usable);
  if (!list.length) return null;
  const official = list.find((entry) => entry.source_grade === 'A');
  const primary = official ?? [...list].sort((left, right) => (
    (right.agreement_count ?? 1) - (left.agreement_count ?? 1)
    || GRADE_RANK[left.source_grade] - GRADE_RANK[right.source_grade]
  ))[0];
  const seen = new Set([text(primary.value)]);
  const variants = [];
  const pool = [...(primary.variants ?? []), ...list.filter((entry) => entry !== primary).flatMap((entry) => [entry, ...(entry.variants ?? [])])];
  for (const variant of pool) {
    if (!usable({...variant, source_grade: variant.source_grade ?? 'D'})) continue;
    const key = text(variant.value);
    if (seen.has(key)) continue;
    seen.add(key);
    variants.push({value: variant.value, source: sourceInfo({...variant, source_grade: variant.source_grade ?? 'D'})});
  }
  return {primary, variants};
}

function normalizeAliasFact(entry) {
  const value = typeof entry?.value === 'string' ? entry.value : entry?.value?.name;
  const variants = (entry?.variants ?? []).map(normalizeAliasFact).filter(Boolean);
  return typeof value === 'string' && value.trim() ? {...entry, value: value.trim(), variants} : null;
}

const handleOf = (value) => {
  const raw = String(value ?? '').trim().replace(/^@/, '');
  return /^[A-Za-z0-9._]{1,30}$/.test(raw) ? raw : '';
};

export function accountLink(field, entry) {
  const value = String(entry.value ?? '').trim();
  if (isHttp(value)) return {href: value, text: value.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '')};
  if (field === 'official_x') {
    const handle = handleOf(value);
    return handle && handle.length <= 15 && !handle.includes('.') ? {href: `https://x.com/${handle}`, text: `@${handle}`} : {href: '', text: value};
  }
  if (field === 'official_ig') {
    const handle = handleOf(value);
    return handle ? {href: `https://www.instagram.com/${handle}/`, text: `@${handle}`} : {href: '', text: value};
  }
  if (field === 'official_blog' && BLOG_HOSTS.test(hostOf(entry.source_url))) return {href: entry.source_url, text: value};
  return {href: '', text: value};
}

const SIMPLE_ROWS = [
  ['name_ja', '日文藝名', {lang: 'ja'}],
  ['name_romaji', '羅馬拼音'],
  ['name_official_zh', null],
  ['name_tw_market', '台灣通行中文名'],
  ['aliases', '別名'],
  ['debut', '出道日', {date: true}],
  ['debut_work', '出道作'],
  ['agency', '經紀公司'],
  ['exclusive_studio', '專屬片商'],
  ['official_x', '官方 X', {account: true}],
  ['official_ig', '官方 IG', {account: true}],
  ['official_blog', '官方部落格', {account: true}],
  ['birth_date', '生日', {date: true}],
  ['height_cm', '身高', {unit: 'cm'}],
  ['TRIPLE', '三圍'],
  ['cup', '罩杯'],
  ['status', '活動狀態'],
  ['status_date', '狀態日期', {date: true}],
  ['name_change', '改名紀錄'],
];

const shape = (field, chosen, options = {}) => {
  const {primary, variants} = chosen;
  const render = (value) => {
    if (options.date) return formatDateValue(value);
    if (options.unit && typeof value === 'number') return `${value} ${options.unit}`;
    return String(value);
  };
  return {
    key: field,
    items: [{
      text: options.account ? accountLink(field, primary).text : render(primary.value),
      href: options.account ? accountLink(field, primary).href : '',
      lang: options.lang ?? '',
      grade: primary.source_grade,
      source: sourceInfo(primary),
    }],
    variants: variants.map((variant) => ({text: render(variant.value), source: variant.source})),
  };
};

export function buildPublicProfile(record, {today = new Date()} = {}) {
  const facts = record?.facts ?? {};
  const chosenOf = (field) => choosePrimary(field === 'aliases'
    ? (facts.aliases ?? []).map(normalizeAliasFact).filter(Boolean)
    : facts[field]);
  const birth = chosenOf('birth_date');
  if (birth && (isUnder18(birth.primary.value, today) || birth.variants.some((item) => isUnder18(item.value, today)))) {
    return {rows: [], jsonld: {sameAs: [], birthDate: ''}, hidden: 'under_18'};
  }
  const rows = [];
  const twMarket = chosenOf('name_tw_market');
  for (const [field, label, options] of SIMPLE_ROWS) {
    let row = null;
    if (field === 'TRIPLE') {
      const parts = [['bust_cm', 'B'], ['waist_cm', 'W'], ['hip_cm', 'H']].map(([key, letter]) => [letter, chosenOf(key)]).filter(([, chosen]) => chosen);
      if (parts.length) {
        const first = sourceInfo(parts[0][1].primary);
        row = {
          key: 'measurements',
          items: parts.map(([letter, chosen]) => ({
            text: `${letter}${chosen.primary.value} cm`, href: '', lang: '', grade: chosen.primary.source_grade, source: sourceInfo(chosen.primary),
          })),
          variants: parts.flatMap(([letter, chosen]) => chosen.variants.map((variant) => ({text: `${letter}${variant.value} cm`, source: variant.source}))),
          shared: parts.every(([, chosen]) => chosen.primary.source_grade === parts[0][1].primary.source_grade
            && chosen.primary.source_url === parts[0][1].primary.source_url),
          sharedSource: first,
        };
      }
    } else {
      const chosen = chosenOf(field);
      if (!chosen) continue;
      if (field === 'name_official_zh' && twMarket && text(twMarket.primary.value) === text(chosen.primary.value)) continue;
      row = shape(field, chosen, options);
      if (field === 'name_official_zh') row.label = chosen.primary.source_grade === 'A' ? '官方中文名' : '中文名稱';
    }
    if (!row) continue;
    row.label ??= label;
    rows.push(row);
  }
  const sameAs = [];
  for (const row of rows) {
    if (!['official_x', 'official_ig', 'official_blog'].includes(row.key)) continue;
    const item = row.items[0];
    if (row.key === 'official_blog') {
      // a deep archive/post URL is not an account identity; only a blog top page may go into sameAs
      try { if (new URL(item.href).pathname.split('/').filter(Boolean).length > 1) continue; } catch { continue; }
    }
    if (item.grade === 'A' && item.href && !sameAs.includes(item.href)) sameAs.push(item.href);
  }
  let birthDate = '';
  if (birth && ['A', 'B'].includes(birth.primary.source_grade) && /^\d{4}-\d{2}-\d{2}$/.test(String(birth.primary.value))) {
    birthDate = String(birth.primary.value);
  }
  return {rows, jsonld: {sameAs, birthDate}, hidden: ''};
}

export async function loadPublicProfiles({root = process.cwd(), directory = 'data/performer-profiles-extra', today = new Date()} = {}) {
  const dir = join(root, directory);
  let names = [];
  try { names = (await readdir(dir)).filter((name) => name.endsWith('.json')).sort(); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const profiles = new Map();
  for (const name of names) {
    const record = JSON.parse(await readFile(join(dir, name), 'utf8'));
    const profile = buildPublicProfile(record, {today});
    if (profile.rows.length) profiles.set(record.id, profile);
  }
  return profiles;
}
