import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {resolveProjectRoot} from './project-root.mjs';
import {isExcluded} from './exclusions.mjs';
import {splitCatalogCodes} from './work-public-profile.mjs';
import {autoExclusionDecision} from '../../scripts/editorial/lib/selection-gate.mjs';

const root = resolveProjectRoot();
const CODE = /^[A-Z0-9]+(?:-[A-Z0-9]+)*-\d+$/u;
const DAY = /^\d{4}-\d{2}-\d{2}$/u;
const explicitSchoolOrAge = /女子校生|國小|18\s*歳未満|未滿\s*18|未満\s*(?:の)?\s*18/u;
const restricted = (title, description = '') => explicitSchoolOrAge.test(`${title ?? ''} ${description}`)
  || autoExclusionDecision({title, description}).excluded;
const tpeDate = new Intl.DateTimeFormat('sv-SE', {timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit'});
export const taipeiToday = () => tpeDate.format(new Date());

async function optionalJson(path) {
  try {
    return JSON.parse(await readFile(resolve(root, path), 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return null;
  }
}

const official = (records = []) => records.filter(({source_grade, verified_at, source_url}) =>
  source_grade === 'A' && verified_at && /^https:\/\//u.test(source_url));
const evidenceUrl = ({source_url, source_product_url}) => source_product_url ?? source_url;

export function compilationRelations(works) {
  const byCode = new Map(works.map((work) => [work.code, work]));
  const relations = new Map();
  const add = (original, compilation, source) => {
    if (!compilation?.compilation || !original || original.compilation || original.code === compilation.code) return;
    for (const [from, to, kind] of [[original, compilation, '收錄於'], [compilation, original, '原始作品']]) {
      const entries = relations.get(from.code) ?? [];
      if (!entries.some(({code}) => code === to.code)) entries.push({
        code: to.code, kind, source, date: to.releaseDate, href: to.href,
        performers: to.performers, maker: to.maker, title: to.title, editions: to.editions,
      });
      relations.set(from.code, entries);
    }
  };
  for (const original of works) {
    for (const row of original.includedIn) {
      for (const compilationCode of (Array.isArray(row.value) ? row.value : splitCatalogCodes(row.value))) {
        add(original, byCode.get(compilationCode), evidenceUrl(row));
      }
    }
  }
  for (const compilation of works.filter(({compilation}) => compilation)) {
    for (const row of compilation.contents ?? []) {
      for (const code of row.value.codes ?? []) {
        add(byCode.get(code), compilation, evidenceUrl(row));
      }
    }
  }
  return relations;
}

function publicRelease({card, performer_ids: performerIds}, facts, record, history) {
  const code = card.catalog_code;
  const supplemental = record?.id === code ? record.facts : {};
  const find = (key) => official(supplemental?.[key])[0]?.value;
  const details = facts?.id === code && facts.fetch_status !== 'unreadable' ? facts : null;
  const title = details?.title_ja;
  if (!CODE.test(code) || isExcluded(code) || restricted(title, find('synopsis'))) return null;
  const sources = new Set((details?.sources ?? []).filter(({url}) => /^https:\/\//u.test(url)).map(({url}) => url));
  const codes = [...(details?.catalog_codes ?? [])];
  for (const [key, version] of [['fanza_code', 'FANZA 品番'], ['dvd_code', 'DVD 品番']]) {
    const value = find(key);
    if (value && !codes.some((item) => item.code === value)) codes.push({code: value, version});
  }
  for (const key of ['work_types', 'fanza_code', 'dvd_code', 'editions', 'distribution_start', 'tags', 'cover', 'reissue', 'compilation_contents']) {
    for (const entry of official(supplemental?.[key])) sources.add(evidenceUrl(entry));
  }
  const types = find('work_types') ?? [];
  const distribution = details?.dates.find(({type}) => type === 'distribution_start')?.value ?? find('distribution_start');
  const officialEditions = official(supplemental?.editions).flatMap(({value}) => value);
  const dvdDate = details?.dates.find(({type}) => type === 'dvd_release')?.value
    ?? officialEditions.find((value) => value?.edition === 'dvd' && value.date)?.date;
  const dvdRuntime = find('dvd_runtime') ?? details?.runtimes.find(({version}) => version === 'DVD')?.minutes;
  const streamingRuntime = find('streaming_runtime') ?? details?.runtimes.find(({version}) => version === '配信版')?.minutes;
  const releaseDate = dvdDate ?? details?.dates.find(({type}) => type === 'official_release')?.value ?? find('official_release');
  const resolution = (find('tags') ?? []).filter((tag) => ['4K', '8K', 'HD', 'FHD', 'ハイビジョン'].includes(tag));
  const maker = details?.maker ?? find('maker');
  const editions = new Set(officialEditions.map((value) => value?.edition).filter(Boolean));
  if (distribution || streamingRuntime) editions.add('streaming');
  if (dvdDate || dvdRuntime) editions.add('dvd');
  const cover = find('cover');
  const contents = official(supplemental?.compilation_contents)
    .filter(({value}) => value && typeof value === 'object' && !Array.isArray(value));
  return {
    code, title, maker, performerIds, performers: card.performers, href: card.href,
    series: details?.series, compilation: types.includes('compilation'),
    standalone: types.includes('standalone') && !types.includes('compilation') && find('reissue') !== true,
    includedIn: official(supplemental?.included_in), contents, reissue: find('reissue') === true,
    publicationTotal: contents.find(({value}) => Number.isSafeInteger(value.total) && value.total >= 0)?.value.total,
    codes: codes.filter(({code}) => typeof code === 'string' && /^[a-z0-9-]+$/iu.test(code)),
    releaseDate, dvdDate, distribution, dvdRuntime, streamingRuntime, resolution, sources: [...sources],
    primarySource: details?.sources[0]?.url, editions: editions.size,
    cover: /^https:\/\/(?:pics|awsimgsrc)\.dmm\.co\.jp\//iu.test(cover ?? '') ? cover : null,
    changes: [...(history?.[code] ?? []), ...(details?.release_history ?? [])]
      .filter(({detail}) => !restricted(detail))
      .sort((a, b) => b.observed.localeCompare(a.observed)),
  };
}

let releaseCatalog;
export function loadPublicReleaseData() {
  releaseCatalog ??= (async () => {
    const [index, history] = await Promise.all([
      optionalJson('data/search-index-v1.json'),
      optionalJson('data/official-release-history.json'),
    ]);
    const works = (await Promise.all(index.movies.map(async (movie) => {
      const code = movie.card.catalog_code;
      if (!CODE.test(code)) return null;
      const [facts, extra] = await Promise.all([
        optionalJson(`data/official-facts/${code}.json`),
        optionalJson(`data/official-facts-extra/${code}.json`),
      ]);
      return publicRelease(movie, facts, extra, history);
    }))).filter(Boolean);
    const relations = compilationRelations(works);
    return new Map(works.map((work) => [work.code, {...work, related: relations.get(work.code) ?? []}]));
  })();
  return releaseCatalog;
}

export function releaseSeriesSummary(works, today) {
  const entries = works.filter(({releaseDate}) => DAY.test(releaseDate ?? ''))
    .sort((a, b) => a.releaseDate.localeCompare(b.releaseDate) || a.code.localeCompare(b.code));
  const released = entries.filter(({releaseDate}) => releaseDate <= today);
  const first = released[0];
  const latest = released.at(-1);
  const next = entries.find(({releaseDate}) => releaseDate > today);
  const days = (from, to) => (Date.parse(to) - Date.parse(from)) / 86400000;
  const yearly = [...Map.groupBy(released, ({releaseDate}) => releaseDate.slice(0, 4))]
    .map(([year, records]) => ({year, count: records.length}));
  const dates = [...new Set(released.map(({releaseDate}) => releaseDate))];
  const intervals = dates.slice(1).map((date, index) => days(dates[index], date));
  const recent = intervals.slice(-5).sort((a, b) => a - b);
  const middle = Math.floor(recent.length / 2);
  const median = !recent.length ? null : recent.length % 2 ? recent[middle] : (recent[middle - 1] + recent[middle]) / 2;
  return {entries, first, latest, next, yearly, recentCount: recent.length, max: intervals.length ? Math.max(...intervals) : null, median,
    elapsed: latest ? days(latest.releaseDate, today) : null};
}

export function workComparisonRecord(work) {
  const fields = [
    ['正式番號', work.code], ['演員', work.performers.join('、')], ['片商', work.maker],
    ['官方原題', work.title], ['官方發售日', work.releaseDate], ['DVD 發售日', work.dvdDate],
    ['數位上架日期', work.distribution], ['DVD 片長', work.dvdRuntime && `${work.dvdRuntime} 分鐘`],
    ['數位版片長', work.streamingRuntime && `${work.streamingRuntime} 分鐘`],
    ['官方畫質標示', work.resolution.join('、')], ['系列', work.series],
    ['正式重新發行', work.reissue ? '官方資料已標示' : null],
    ['官方商品識別碼', work.codes.map(({version, code}) => `${version} ${code}`).join('、')],
    ['收錄對照', work.related.map(({kind, code}) => `${kind} ${code}`).join('、')],
    ['資料來源', work.sources.join('　')],
  ].filter(([, value]) => value);
  return {code: work.code, codes: work.codes, title: work.title, maker: work.maker,
    performerIds: work.performerIds, standalone: work.standalone, primarySource: work.primarySource,
    related: work.related.map(({code}) => ({code})), fields};
}

export function performerCollaborations(performer, records, names, seriesByWork) {
  const knownKinds = new Map((performer.encyclopedia?.filmography ?? []).map(({code, kind}) => [code, kind]));
  const groups = new Map();
  for (const card of performer.public_works) {
    const work = records.get(card.catalog_code);
    if (!work) continue;
    const kind = knownKinds.get(work.code);
    const category = work.compilation || kind === 'compilation' ? '合集共同列名'
      : work.reissue || kind === 'reissue' ? '再版共同列名'
        : work.standalone || ['costar', 'multi'].includes(kind) ? '單體作品共同出演' : '發行性質未確認的共同列名';
    for (const personId of work.performerIds) {
      if (personId === performer.stable_performer_id || !names.has(personId)) continue;
      const person = groups.get(personId) ?? {name: names.get(personId), works: []};
      person.works.push({code: work.code, href: work.href, category, date: work.releaseDate,
        maker: work.maker, series: work.series ?? seriesByWork.get(card.stable_movie_id)?.[0]?.source_name});
      groups.set(personId, person);
    }
  }
  return [...groups.values()].map(({name, works}) => {
    const original = works.filter(({category}) => category === '單體作品共同出演');
    const dates = original.map(({date}) => date).filter(Boolean).sort();
    return {name, works, count: original.length, first: dates[0], last: dates.at(-1),
      makers: [...new Set(original.map(({maker}) => maker).filter(Boolean))],
      series: [...new Set(original.map(({series}) => series).filter(Boolean))]};
  }).sort((a, b) => b.count - a.count || b.works.length - a.works.length || a.name.localeCompare(b.name, 'zh-Hant'));
}
