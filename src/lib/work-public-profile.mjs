// View-model for the 「作品公開資料」 block, built from data/official-facts-extra.
import {readFile, readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {protectedWork} from '../../scripts/data/data-completeness-model.mjs';
import {STUDENT_AGE_REVIEW_WORKS} from '../../scripts/data/import-work-answers.mjs';
import {isControlWork} from './control-group.mjs';
import {namesMatch} from './official-facts-match.mjs';
import {
  EXTERNAL_LINK_REL, OFFICIAL_SOURCE_LABEL, PUBLIC_WEB_SOURCE_LABEL, VARIANT_HEADING,
  formatDateValue, sourceInfo,
} from './performer-public-profile.mjs';

export {EXTERNAL_LINK_REL, OFFICIAL_SOURCE_LABEL, PUBLIC_WEB_SOURCE_LABEL, VARIANT_HEADING, formatDateValue};

const GRADE_RANK = {A: 0, B: 1, C: 2, D: 3};
const text = (value) => String(Array.isArray(value) ? value.join('、') : value ?? '').normalize('NFKC').replace(/\s+/g, '').toLowerCase();
const isHttp = (url) => { try { return /^https?:$/.test(new URL(url).protocol); } catch { return false; } };
const hostOf = (url) => { try { return new URL(url).hostname; } catch { return ''; } };

const usable = (entry) => entry && entry.value !== undefined && entry.value !== null && entry.value !== ''
  && (!Array.isArray(entry.value) || entry.value.length > 0)
  && isHttp(entry.source_url) && ['A', 'B', 'C', 'D'].includes(entry.source_grade);

export function workSource(entry) {
  const info = sourceInfo(entry);
  const href = isHttp(entry.source_product_url) ? entry.source_product_url : entry.source_url;
  const verified = entry.verified_at ? `核對日 ${entry.verified_at}` : '';
  return {...info, url: href, title: [hostOf(href), verified].filter(Boolean).join('・')};
}

// as_primary:false attributions never become the main value; they only appear under 又譯／另有說法.
export function chooseWorkPrimary(entries = []) {
  const all = entries.filter(usable);
  const list = all.filter((entry) => entry.as_primary !== false);
  const deferred = all.filter((entry) => entry.as_primary === false);
  if (!list.length && !deferred.length) return null;
  let primary = null;
  if (list.length) {
    primary = list.find((entry) => entry.source_grade === 'A') ?? [...list].sort((left, right) => (
      (right.agreement_count ?? 1) - (left.agreement_count ?? 1)
      || GRADE_RANK[left.source_grade] - GRADE_RANK[right.source_grade]
    ))[0];
  }
  const seen = new Set(primary ? [text(primary.value)] : []);
  const variants = [];
  const pool = [
    ...(primary?.variants ?? []),
    ...list.filter((entry) => entry !== primary).flatMap((entry) => [entry, ...(entry.variants ?? [])]),
    ...deferred.flatMap((entry) => [entry, ...(entry.variants ?? [])]),
  ];
  for (const variant of pool) {
    if (!usable({...variant, source_grade: variant.source_grade ?? 'D'})) continue;
    const key = text(variant.value);
    if (seen.has(key)) continue;
    seen.add(key);
    variants.push({value: variant.value, source: workSource({...variant, source_grade: variant.source_grade ?? 'D'})});
  }
  return {primary, variants};
}

export const WORK_TYPE_LABEL = {standalone: '單體作品', compilation: '精選集／總集篇', vr: 'VR'};
export const EDITION_LABEL = {streaming: '配信', dvd: 'DVD', blu_ray: '藍光'};
export const CREDIT_LABEL = {credited: '有獨立官方署名', uncredited: '官方未列演員'};

export function formatList(value) {
  return (Array.isArray(value) ? value : [value]).map((item) => String(item).trim()).filter(Boolean).join('、');
}

export function formatWorkTypes(value) {
  return (Array.isArray(value) ? value : [value]).map((item) => WORK_TYPE_LABEL[item] ?? item).filter(Boolean).join('、');
}

export function formatEditions(value) {
  const list = Array.isArray(value) ? value : [value];
  return list.map((item) => {
    if (!item || typeof item !== 'object') return '';
    const parts = [EDITION_LABEL[item.edition] ?? item.edition];
    if (item.date) parts.push(formatDateValue(item.date));
    if (item.minutes != null && item.minutes !== '') parts.push(`${item.minutes} 分鐘`);
    return parts.filter(Boolean).join(' ');
  }).filter(Boolean).join('；');
}

export function formatCreditStatus(value) {
  return CREDIT_LABEL[value] ?? String(value);
}

export function formatRuntime(value) {
  return typeof value === 'number' ? `${value} 分鐘` : String(value);
}

export function hiddenReasonForWork(id) {
  if (isControlWork(id)) return 'control';
  if (protectedWork(id)) return 'protected';
  if (STUDENT_AGE_REVIEW_WORKS.has(id)) return 'pending_review';
  return '';
}


const foldPerformerName = (value) => String(value ?? '').normalize('NFKC').replace(/\s+/gu, '').replace(/[・·．。．'’\-_/]/gu, '').toLowerCase();

export function splitPerformerNames(value) {
  return String(value ?? '').split(/[、，,]/u).map((item) => item.trim()).filter(Boolean);
}

export function performerLookupNames(person = {}) {
  return [
    person.name_ja,
    person.primary_display_name,
    person.display_name_zh_tw,
    person.source_name,
    ...(person.schema_alternate_names ?? []),
    ...(person.public_alias_names ?? []),
    ...(person.public_aliases ?? []).map((item) => item?.name ?? item),
    ...(person.searchable_aliases ?? []).map((item) => item?.name ?? item),
  ].flat().map((item) => String(item ?? '').trim()).filter(Boolean);
}

export function findPerformerPage(name, performers = []) {
  const target = foldPerformerName(name);
  if (!target) return null;
  const exact = [];
  const loose = [];
  for (const person of performers) {
    if (!person?.href) continue;
    const names = performerLookupNames(person);
    if (names.some((item) => foldPerformerName(item) === target)) exact.push(person);
    else if (names.some((item) => namesMatch(item, name))) loose.push(person);
  }
  const hits = exact.length ? exact : loose;
  if (hits.length !== 1) return null;
  return {href: hits[0].href, stable_performer_id: hits[0].stable_performer_id ?? ''};
}

export function performerNameParts(value, performers = []) {
  return splitPerformerNames(value).map((item) => {
    const hit = findPerformerPage(item, performers);
    return {text: item, href: hit?.href ?? '', stable_performer_id: hit?.stable_performer_id ?? ''};
  });
}

export function attachWorkPerformerLinks(profile, performers = []) {
  if (!profile?.rows?.length) return profile;
  const linkRow = (row) => {
    if (row.key !== 'performers_ja' && row.key !== 'performers_zh') return row;
    return {
      ...row,
      items: (row.items ?? []).map((item) => ({...item, parts: performerNameParts(item.text, performers)})),
      variants: (row.variants ?? []).map((item) => ({...item, parts: performerNameParts(item.text, performers)})),
    };
  };
  return {...profile, rows: profile.rows.map(linkRow)};
}


export function splitCatalogCodes(value) {
  return String(value ?? '').split(/[、，,；;]/u).map((item) => item.trim()).filter(Boolean);
}

export function normalizeCatalogId(value) {
  return String(value ?? '').trim().toUpperCase().replace(/—/g, '-');
}

export function findWorkPage(code, works = []) {
  const id = normalizeCatalogId(code);
  if (!id) return null;
  const hits = works.filter((work) => {
    const workId = normalizeCatalogId(work.id ?? work.catalog ?? '');
    const slug = String(work.slug ?? work.href ?? '').replace(/\/+$/u, '').split('/').pop().toUpperCase();
    return workId === id || slug === id;
  });
  if (hits.length !== 1) return null;
  const href = hits[0].href || `/works/${normalizeCatalogId(hits[0].id).toLowerCase()}/`;
  return {href, id: normalizeCatalogId(hits[0].id)};
}

export function catalogCodeParts(value, works = []) {
  return splitCatalogCodes(value).map((item) => {
    const hit = findWorkPage(item, works);
    return {text: item, href: hit?.href ?? '', stable_work_id: hit?.id ?? ''};
  });
}

export function attachWorkCatalogLinks(profile, works = []) {
  if (!profile?.rows?.length) return profile;
  const linkRow = (row) => {
    if (row.key !== 'included_in') return row;
    return {
      ...row,
      items: (row.items ?? []).map((item) => ({...item, parts: catalogCodeParts(item.text, works)})),
      variants: (row.variants ?? []).map((item) => ({...item, parts: catalogCodeParts(item.text, works)})),
    };
  };
  return {...profile, rows: profile.rows.map(linkRow)};
}

const ROW_SPECS = [
  ['performers_ja', '女優歸屬', {lang: 'ja'}],
  ['performers_zh', '演員中文名'],
  ['credit_status', '掛名狀態', {format: formatCreditStatus}],
  ['editions', '版本日期／片長', {format: formatEditions}],
  ['official_release', '官方發售日', {date: true}],
  ['distribution_start', '配信開始日', {date: true}],
  ['dvd_runtime', 'DVD 片長', {format: formatRuntime}],
  ['streaming_runtime', '配信片長', {format: formatRuntime}],
  ['included_in', '收錄於精選集', {format: formatList}],
  ['dvd_code', 'DVD 品番'],
  ['fanza_code', 'FANZA 品番'],
  ['label', '廠牌'],
  ['maker', '片商'],
  ['work_types', '作品類型', {format: formatWorkTypes}],
  ['tags', '官方標籤', {format: formatList, lang: 'ja'}],
];

const renderValue = (value, options = {}) => {
  if (options.format) return options.format(value);
  if (options.date) return formatDateValue(value);
  if (Array.isArray(value)) return formatList(value);
  return String(value);
};

export function buildWorkPublicProfile(record, {today = new Date()} = {}) {
  const id = record?.id;
  const hidden = hiddenReasonForWork(id);
  if (hidden) return {rows: [], hidden, id};
  const facts = record?.facts ?? {};
  const rows = [];
  for (const [field, label, options = {}] of ROW_SPECS) {
    const chosen = chooseWorkPrimary(facts[field]);
    if (!chosen) continue;
    if (!chosen.primary && !chosen.variants.length) continue;
    const row = {
      key: field,
      // DEEP'S lists only 収録時間, not a DVD edition. Keep this correction
      // scoped to the verified work/value/source; never relabel another DVD.
      label: id === 'DVMM-457' && field === 'dvd_runtime'
        && chosen.primary?.value === 125
        && chosen.primary?.source_url === 'https://deeps.net/item/detail.php?dvmm-457'
        && !chosen.variants.length
        ? '片商單品頁片長（未標版本）' : label,
      items: chosen.primary
        ? [{
          text: renderValue(chosen.primary.value, options),
          href: '',
          lang: options.lang ?? '',
          grade: chosen.primary.source_grade,
          source: workSource(chosen.primary),
        }]
        : [],
      variants: chosen.variants.map((variant) => ({
        text: renderValue(variant.value, options),
        source: variant.source,
      })),
    };
    if (!row.items.length && !row.variants.length) continue;
    if (row.items.some((item) => !item.text) && !row.variants.length) continue;
    rows.push(row);
  }
  return {rows, hidden: '', id};
}

export async function loadPublicWorkProfiles({root = process.cwd(), directory = 'data/official-facts-extra'} = {}) {
  const dir = join(root, directory);
  let names = [];
  try { names = (await readdir(dir)).filter((name) => name.endsWith('.json')).sort(); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const profiles = new Map();
  for (const name of names) {
    const record = JSON.parse(await readFile(join(dir, name), 'utf8'));
    const profile = buildWorkPublicProfile(record);
    if (profile.rows.length) profiles.set(record.id, profile);
  }
  return profiles;
}
