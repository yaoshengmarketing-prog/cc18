import {readFile, readdir} from 'node:fs/promises';
import {isControlWork} from '../../src/lib/control-group.mjs';
import {STUDIOS} from '../editorial/fetch-official-facts.mjs';

export const today = () => new Date().toLocaleDateString('sv-SE', {timeZone: 'Asia/Taipei'});
export const readJson = async (path) => JSON.parse(await readFile(path, 'utf8'));
export async function readOptional(path) {
  try { return await readJson(path); }
  catch (error) { if (error.code !== 'ENOENT') throw error; return {}; }
}
export async function jsonFiles(directory) {
  try { return (await readdir(directory)).filter((name) => name.endsWith('.json')).sort(); }
  catch (error) { if (error.code !== 'ENOENT') throw error; return []; }
}

export const workFields = {
  catalog_code: '番號', catalog_variants: '番號別寫', title_ja: '日文正式片名',
  title_official_zh: '官方中文片名', title_site_translation: '本站中文譯名', title_source_title: '來源站片名',
  performers_ja: '官方日文署名', performers_zh: '演員中文名', maker: '片商', label: '廠牌',
  series: '系列', director: '導演', official_release: '官方發售日', distribution_start: '配信開始日',
  dvd_runtime: 'DVD 片長', streaming_runtime: '配信片長', dvd_code: 'DVD 品番', fanza_code: 'FANZA 品番',
  official_page: '片商作品頁與核對日', fanza_page: 'FANZA 商品頁與核對日', synopsis: '官方簡介',
  tags: '官方標籤', cover: '封面來源', editions: '版本日期／片長',
  included_in: '收錄於精選集', work_types: '作品類型', credit_status: '掛名狀態',
};
export const performerFields = {
  name_ja: '日文藝名', name_romaji: '羅馬拼音', name_official_zh: '官方中文主名',
  name_tw_market: '台灣市場中文主名', name_site_translation: '本站中文主名', aliases: '別名',
  debut: '出道日', debut_work: '出道作', agency: '經紀公司', official_x: '官方 X',
  official_ig: '官方 IG', official_blog: '官方部落格', birth_date: '生日', height_cm: '身高',
  bust_cm: '胸圍', waist_cm: '腰圍', hip_cm: '臀圍', cup: '罩杯', status: '活動狀態', status_date: '狀態日期',
  timeline: '本站作品年表', sources: '人物資料來源與核對日',
  exclusive_studio: '專屬片商', name_change: '改名紀錄',
};
export const minorTerms = /國中|小[學学]生|中[學学]生|高中|女子[校高]生|女子校学生|高校生|中学生|未[滿満]18|(?<![a-z])JK(?![a-z])|J[●○〇◯Ｋ]/iu;
export const protectedWork = (id) => isControlWork(id) || ['WAAA-699', 'CEAD-763', 'ORECS-725', 'TKG-003', 'TKG-004'].includes(id);
export const hasValue = (value) => value !== undefined && value !== null && value !== ''
  && (!Array.isArray(value) || value.length > 0);
export const validDate = (date) => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
  && !Number.isNaN(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date && date <= today();
export const urlHost = (url) => URL.canParse(url) && /^https?:\/\//i.test(url) ? new URL(url).hostname : '';
export const fanza = (url) => /(^|\.)(dmm\.co\.jp|fanza\.jp)$/i.test(urlHost(url));
const studioDomains = new Set(Object.values(STUDIOS).map(({url}) => urlHost(typeof url === 'function' ? url('TEST-001') : url)).filter(Boolean));
const agencyDomains = /(^|\.)(cmore\.jp|t-powers\.co\.jp|arm-p\.com|mines-pro\.jp|8man\.jp|all-promotion\.com|life-promotion\.com|wish-promotion\.jp|botan-pro\.com|linx\.live|modelz\.tv|nax-pro\.com|lightpro\.jp|style-1\.jp|alive-pro\.tokyo|listarpro\.com|krone-web\.jp|hanaya-project\.co\.jp|actenter\.com|startup0701\.net|ys-entertainment\.jp)$/i;
const agencyProfilePages = [
  /^https:\/\/bambi\.ne\.jp\/model\.php\?id=[1-9]\d*$/,
  /^https:\/\/dino-j\.com\/model\/[a-z0-9-]+\/?$/,
  /^https:\/\/attractive-llc\.net\/model\/?$/,
];
const isAgencyProfilePage = (url) => typeof url === 'string'
  && agencyProfilePages.some((pattern) => pattern.test(url));
const sodBiographyPage = 'https://news.sod.co.jp/adultvideo/whats-new/121005/';
const sodEditorialPages = new Set([
  sodBiographyPage,
  'https://news.sod.co.jp/adultvideo/whats-new/102247/',
]);
const isMakerBiographyPage = (url) => url === sodBiographyPage
  || (typeof url === 'string' && /^https:\/\/s1s1s1\.com\/actress\/detail\/[1-9]\d*\/?$/.test(url));
const performerPlatforms = /(^|\.)(x\.com|instagram\.com|ameblo\.jp|twitcasting\.tv|miss\.co\.jp)$/i;
export const legacyGrade = (url) => {
  const host = urlHost(url);
  if (fanza(url) || studioDomains.has(host) || agencyDomains.test(host) || isAgencyProfilePage(url)
    || sodEditorialPages.has(url)
    || ['sakaba.sod.co.jp', 'nakasakiyukine.blog.jp', 'miss.co.jp'].includes(host)) return 'A';
  if (/(^|\.)(chinatimes\.com|ettoday\.net|udn\.com|setn\.com|nownews\.com|aduo\.com\.tw)$/i.test(host)) return 'B';
  if (/(^|\.)wikipedia\.org$/i.test(host)) return 'C';
  return null;
};
export const fact = (value, source) => ({
  value, source_url: source?.source_url ?? source?.url,
  verified_at: source?.verified_at ?? source?.checked_at,
  source_grade: source?.source_grade ?? legacyGrade(source?.source_url ?? source?.url),
});
export const PUBLIC_WEB_ATTRIBUTION = '網路公開資料整理';
export const VARIANT_LABEL = '又譯／另有說法';
export const allowedGrades = ['A', 'B', 'C', 'D'];
export const isOfficialPrivateFactSource = (entry) =>
  agencyDomains.test(urlHost(entry.source_url))
  || isAgencyProfilePage(entry.source_url)
  || isMakerBiographyPage(entry.source_url)
  || (entry.source_kind === 'performer_official' && performerPlatforms.test(urlHost(entry.source_url)));
export const needsPublicWebAttribution = (grade) => grade === 'C' || grade === 'D';
export const complete = (entry) => hasValue(entry?.value) && Boolean(urlHost(entry.source_url))
  && validDate(entry.verified_at) && allowedGrades.includes(entry.source_grade)
  && (!needsPublicWebAttribution(entry.source_grade) || entry.attribution === PUBLIC_WEB_ATTRIBUTION);
export const validVariants = (entry) => {
  if (entry?.variants === undefined) return true;
  return Array.isArray(entry.variants) && entry.variants.every((variant) => hasValue(variant?.value)
    && Boolean(urlHost(variant.source_url)) && variant.label === VARIANT_LABEL
    && (variant.verified_at === undefined || validDate(variant.verified_at))
    && (variant.source_grade === undefined || allowedGrades.includes(variant.source_grade)));
};

const privateKey = /^(?:realname|birthname|legalname|privatename|privateaccounts?|privatesocialmedia|relationship(?:status|history)?|health(?:status|information|history)?|medical(?:history|information)?|address|homeaddress|residentialaddress|phone(?:number)?|personalphone|personalemail|真實姓名|私人帳號|感情|健康|住址)$/iu;
export function prohibitedFields(record, path = '') {
  if (!record || typeof record !== 'object') return [];
  return Object.entries(record).flatMap(([key, value]) => {
    const field = path ? `${path}.${key}` : key;
    return [
      ...(privateKey.test(key.replace(/[_ -]/g, '')) ? [field] : []),
      ...prohibitedFields(value, field),
    ];
  });
}

export function validateSupplement(record, id, fields) {
  const errors = prohibitedFields(record);
  if (record.schema_version !== 1 || record.id !== id || !record.facts ||
    Array.isArray(record.facts) || typeof record.facts !== 'object' || !Object.keys(record.facts).length) errors.push('record');
  for (const [key, entries] of Object.entries(record.facts ?? {})) {
    if (!Object.hasOwn(fields, key) || !Array.isArray(entries) || !entries.length
      || entries.some((entry) => !complete(entry) || !validVariants(entry)
        || (entry.source_product_url !== undefined && !urlHost(entry.source_product_url)))) errors.push(key);
    if (['birth_date', 'height_cm', 'bust_cm', 'waist_cm', 'hip_cm'].includes(key)
      && Array.isArray(entries) && entries.some((entry) => {
        if (entry?.source_grade === 'A') {
          return !isOfficialPrivateFactSource(entry);
        }
        return !complete(entry);
      })) errors.push(key);
  }
  return errors;
}

export function validateCorrection(record, id, fields) {
  const errors = prohibitedFields(record);
  if (record.schema_version !== 1 || record.id !== id || !Array.isArray(record.correction_history)
      || !record.correction_history.length) return [...errors, 'record'];
  record.correction_history.forEach((entry, index) => {
    if (!entry || !Object.hasOwn(fields, entry.field) || !Object.hasOwn(entry, 'old_value')
      || !Object.hasOwn(entry, 'new_value') || JSON.stringify(entry.old_value) === JSON.stringify(entry.new_value)
      || !validDate(entry.corrected_at) || !validDate(entry.verified_at)
      || !allowedGrades.includes(entry.source_grade)
      || (needsPublicWebAttribution(entry.source_grade) && entry.attribution !== PUBLIC_WEB_ATTRIBUTION)
      || !urlHost(entry.source_url)
      || !/^[a-f0-9]{40}$/.test(entry.commit) || typeof entry.reason !== 'string' || !entry.reason.trim()) errors.push(index);
  });
  return errors;
}
