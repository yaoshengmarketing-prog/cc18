import {readFile, rename, rm, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildApprovedPerformerTitleNames, isChineseName} from '../../src/lib/performer-title-name.mjs';

const root = new URL('../../', import.meta.url);
const readJson = async (rootDir, path) => JSON.parse(await readFile(new URL(path, rootDir), 'utf8'));
const outputPath = 'data/localization/pending-actress-names.json';
const cleanName = (name) => name?.trim() || null;
const byId = (a, b) => a.stable_actor_id.localeCompare(b.stable_actor_id, 'en');
const dateFor = ({card}) => card.source_release_date ?? card.release_date ?? '';

function yearsBefore(date, years) {
  const cutoff = new Date(date);
  cutoff.setUTCFullYear(cutoff.getUTCFullYear() - years);
  return cutoff.toISOString().slice(0, 10);
}

export function collectPendingActressNames(localization, index, pending) {
  const known = new Map(localization.performers.map((person) => [person.source_actor_id, person]));
  const approvedNames = buildApprovedPerformerTitleNames(localization);
  const pendingIds = new Set(pending.stable_actor_ids);
  const latestLeadDate = new Map();
  let asOf = '';
  for (const movie of index.movies) {
    const day = dateFor(movie);
    if (day > asOf) asOf = day;
    const [lead] = movie.performer_ids;
    if (lead && day > (latestLeadDate.get(lead) ?? '')) latestLeadDate.set(lead, day);
  }
  // Using the latest indexed source date keeps the same inputs reproducible.
  const twoYearsAgo = asOf ? yearsBefore(asOf, 2) : null;
  const fiveYearsAgo = asOf ? yearsBefore(asOf, 5) : null;
  const performers = [];
  for (const person of index.performers) {
    const id = person.stable_actor_id;
    const primary = cleanName(person.display_name);
    const entry = known.get(id);
    const approved = approvedNames.get(id);
    const japanese = cleanName(approved?.name_ja) ?? cleanName(person.names?.name_ja?.value) ?? cleanName(entry?.name_ja);
    const chinese = cleanName(approved?.display_name_zh_tw) ?? cleanName(entry?.display_name_zh_tw) ?? cleanName(person.names?.display_name_zh_tw?.value);
    const chinesePrimary = Boolean(primary && isChineseName(primary));
    const reasons = [
      !entry && !approved && 'missing_localization_record',
      !japanese && 'missing_japanese_name',
      !chinesePrimary && !cleanName(approved?.display_name_zh_tw) && 'primary_name_not_chinese',
      pendingIds.has(id) && 'pending_title_name_review',
    ].filter(Boolean);
    if (!reasons.length) continue;
    const leadDate = latestLeadDate.get(id);
    performers.push({
      stable_actor_id: id,
      primary_name: primary,
      japanese_name: japanese,
      chinese_name: chinese,
      chinese_status: chinese ? 'recorded' : chinesePrimary ? 'han_primary_only' : 'missing',
      work_count: new Set(person.related_movie_ids).size,
      lead_within_2_years: Boolean(leadDate && twoYearsAgo && leadDate >= twoYearsAgo),
      lead_within_5_years: Boolean(leadDate && fiveYearsAgo && leadDate >= fiveYearsAgo),
      reasons,
    });
  }
  performers.sort((a, b) => Number(b.lead_within_2_years) - Number(a.lead_within_2_years)
    || Number(b.lead_within_5_years) - Number(a.lead_within_5_years)
    || b.work_count - a.work_count || byId(a, b));
  return {schema_version: 1, performers};
}

export async function writePendingActressNames(rootDir = root) {
  const result = collectPendingActressNames(...await Promise.all([
    readJson(rootDir, 'data/localization/performers-zh-tw.json'),
    readJson(rootDir, 'data/search-index-v1.json'),
    readJson(rootDir, 'data/localization/performer-title-name-pending.json'),
  ]));
  const output = new URL(outputPath, rootDir);
  const next = JSON.stringify(result, null, 2) + '\n';
  const current = await readFile(output, 'utf8').catch((error) => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  });
  if (next !== current) {
    const temporary = new URL(outputPath + '.' + process.pid + '.tmp', rootDir);
    try {
      await writeFile(temporary, next);
      await rename(temporary, output);
    } finally {
      await rm(temporary, {force: true});
    }
  }
  return {count: result.performers.length, changed: next !== current};
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const {count, changed} = await writePendingActressNames();
  console.log(`待補女優姓名：${count} 筆（${changed ? '已更新' : '內容相同'}）`);
}
