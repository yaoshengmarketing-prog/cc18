import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {
  ATTRIBUTION_FIELD_LABEL, ATTRIBUTION_NOTE, ATTRIBUTION_STANDARD,
  FIELD_TABLE_COLUMNS, MISSING_RESEARCH_DATA_RULE, PERFORMER_STANDARD, RESEARCH_RULES_BULLETS, WORK_STANDARD,
  assertResearchPromptText,
} from './research-prompt-rules.mjs';
import {loadPublishedMovieCardCatalog} from '../../src/lib/movie-master.mjs';
import {loadPerformerCatalog} from '../../src/lib/performer-catalog.mjs';
import {
  complete, fact, fanza, hasValue, jsonFiles, legacyGrade, minorTerms, performerFields,
  prohibitedFields, protectedWork, readJson, readOptional, today, validateCorrection,
  validateSupplement, workFields,
} from './data-completeness-model.mjs';

const reportDir = 'reports/data';
const gscPath = 'data/gsc-baselines/jav-com-tw-2026-11-29.json';
const evidence = (value, source) => hasValue(value) ? [fact(value, source)] : [];
const unverified = (values = []) => values.filter(hasValue).map((value) => ({value}));
const fieldState = (entries = []) => {
  const valued = entries.filter((entry) => hasValue(entry.value));
  return !valued.length ? 'missing' : valued.every(complete) ? 'complete' : 'unsourced';
};
const readFolder = async (dir) => Object.fromEntries(await Promise.all((await jsonFiles(dir))
  .map(async (file) => [file.slice(0, -5), await readJson(`${dir}/${file}`)])));
const streaming = /配信|stream|digital/iu;
const dvd = /DVD/iu;
const bluRay = /Blu[ -]?ray|ブルーレイ/iu;
const isFanzaProduct = (url) => fanza(url) && /\/av\/content\/\?id=|\/(?:digital\/videoa|mono\/dvd)\/-\/detail\//i.test(url);
const edition = (value) => dvd.test(value) ? 'dvd' : bluRay.test(value) ? 'blu_ray' : streaming.test(value) ? 'streaming' : null;

export function officialTypes(tags = [], title = '') {
  const types = new Set();
  for (const tag of tags) {
    if (/^(?:ベスト(?:・総集編)?|総集編|総集編・ベスト|傑作選|BEST|精選集)$/iu.test(tag)) types.add('compilation');
    if (/^(?:VR(?:専用|作品|動画)?|VR対応)$/iu.test(tag)) types.add('vr');
    if (/^(?:単体作品|單體作)$/u.test(tag)) types.add('standalone');
  }
  if (/総集編|ベスト版|\bBEST\b/iu.test(title)) types.add('compilation');
  if (/^(?:【VR[^】]*】|\[VR\]|VR[ -])|VR(?:専用|作品)/iu.test(title)) types.add('vr');
  return [...types];
}

function workFacts(card, old, source, listing, supplement, sourceTitle, localizedCast) {
  const sources = old.sources ?? [];
  const indexed = (items, getValue) => items.flatMap((item) => evidence(getValue(item), sources[item.source]));
  const dates = old.dates ?? [];
  const runtimes = old.runtimes ?? [];
  const codes = old.catalog_codes ?? [];
  const pages = sources.filter((entry) => old.fetch_status === 'read' && legacyGrade(entry.url) === 'A');
  const opened = (listing.links ?? []).filter((entry) => entry.opened === true);
  const fields = {
    catalog_code: unverified([card.catalog_code]), catalog_variants: unverified([card.catalog_code.replaceAll('-', '')]),
    title_ja: unverified([old.title_ja ?? source.original_title_ja]),
    title_source_title: unverified([sourceTitle]), performers_ja: unverified(old.performers_ja),
    performers_zh: unverified(localizedCast),
    maker: unverified([old.maker ?? (typeof source.studio === 'string' ? source.studio : source.studio?.name)]),
    series: unverified([old.series]),
    director: unverified([old.director]), label: evidence(listing.label?.value, listing.label),
    official_release: indexed(dates.filter(({type}) => ['official_release', 'dvd_release'].includes(type)), (d) => d.value),
    distribution_start: indexed(dates.filter(({type}) => type === 'distribution_start'), (d) => d.value),
    dvd_runtime: indexed(runtimes.filter(({version}) => dvd.test(version)), (r) => r.minutes),
    streaming_runtime: indexed(runtimes.filter(({version}) => streaming.test(version)), (r) => r.minutes),
    dvd_code: unverified(codes.filter(({version}) => dvd.test(version)).map(({code}) => code)),
    fanza_code: unverified(codes.filter(({version}) => /^FANZA (?:品番|CID)$/iu.test(version)).map(({code}) => code)),
    official_page: [...pages, ...opened].filter(({url}) => !fanza(url) && legacyGrade(url) === 'A').flatMap((entry) => evidence(entry.url, entry)),
    fanza_page: [...pages, ...opened].filter(({url}) => isFanzaProduct(url)).flatMap((entry) => evidence(entry.url, entry)),
    cover: unverified([source.cover_source_url ?? card.source_cover]),
    editions: [
      ...indexed(dates.filter(({type, label}) => ['dvd_release', 'distribution_start'].includes(type) || edition(label)),
        (d) => ({edition: d.type === 'dvd_release' ? 'dvd' : d.type === 'distribution_start' ? 'streaming' : edition(d.label), date: d.value, date_type: d.type})),
      ...indexed(runtimes.filter(({version}) => edition(version)), (r) => ({edition: edition(r.version), minutes: r.minutes})),
    ],
    credit_status: unverified([old.performers_status === 'unlisted' && old.fetch_status === 'read'
      ? 'uncredited' : old.performers_ja?.length ? 'credited' : null]),
  };
  for (const [key, entries] of Object.entries(supplement.facts ?? {})) {
    if (key === 'editions') fields[key].push(...entries);
    else fields[key] = entries;
  }
  return fields;
}

function personFacts(person, loc, profile, supplement) {
  const enc = person.encyclopedia;
  const sourceById = new Map((enc?.sources ?? []).map((source) => [source.id, source]));
  const encSource = enc?.status?.source_ids?.map((id) => sourceById.get(id)).find((source) => legacyGrade(source?.url) === 'A');
  const fields = {
    name_ja: evidence(profile.name_ja ?? loc.name_ja ?? person.name_ja, profile.name_source),
    name_romaji: evidence(profile.name_romaji ?? enc?.identity?.romaji, profile.name_source),
    aliases: [...(loc.aliases ?? []), ...(enc?.identity?.aliases ?? [])].flatMap((a) => evidence(a.name, a.source)),
    debut: evidence(profile.debut?.year_month, profile.debut?.source),
    debut_work: evidence(profile.debut_work?.catalog_code, profile.debut_work?.source),
    exclusive_studio: evidence(profile.exclusive_studio?.name, profile.exclusive_studio?.source),
    name_change: evidence(profile.name_change?.date, profile.name_change?.sources?.[0]),
    status: evidence(enc?.status?.state === 'unknown' ? null : enc?.status?.state, encSource),
    status_date: evidence(enc?.status?.date, encSource),
    timeline: unverified(person.timeline?.length ? [person.timeline.map(({catalog_code, release_date}) => ({catalog_code, release_date}))] : []),
    sources: [
      ...[profile.name_source, profile.debut?.source, profile.debut_work?.source, profile.exclusive_studio?.source]
        .filter(Boolean).flatMap((source) => evidence(source.url, source)),
      ...(enc?.sources ?? []).filter((source) => legacyGrade(source.url)).flatMap((source) => evidence(source.url, source)),
    ],
  };
  const aliasMatchingDisplay = (loc.aliases ?? []).find((alias) => alias.name === person.display_name_zh_tw);
  const market = loc.verification_status === 'VERIFIED_TW_MARKET' || aliasMatchingDisplay?.type === 'VERIFIED_TW_MARKET_NAME';
  const officiallyChinese = aliasMatchingDisplay?.type === 'OFFICIAL_ZH_NAME';
  if (person.display_name_zh_tw && person.display_name_zh_tw !== person.name_ja) {
    if (market || officiallyChinese || loc.verification_status === 'VERIFIED_ORTHOGRAPHIC') {
      const key = market ? 'name_tw_market' : officiallyChinese ? 'name_official_zh' : 'name_site_translation';
      fields[key] = evidence(person.display_name_zh_tw, aliasMatchingDisplay?.source);
    }
  }
  for (const key of ['birth_date', 'height_cm', 'bust_cm', 'waist_cm', 'hip_cm']) {
    const item = profile[key];
    if (item) fields[key] = evidence(item.value, item.source);
  }
  for (const [key, entries] of Object.entries(supplement.facts ?? {})) {
    if (key === 'aliases') {
      const checkedNames = new Set(entries.map(({value}) => value.name));
      fields.aliases = [...fields.aliases.filter(({value}) => !checkedNames.has(value)), ...entries];
    } else if (key === 'sources') {
      const checkedUrls = new Set(entries.map(({value}) => value));
      fields.sources = [...fields.sources.filter(({value}) => !checkedUrls.has(value)), ...entries];
    } else {
      fields[key] = entries;
    }
  }
  return fields;
}

function coverage(rows, fields) {
  return Object.fromEntries(Object.keys(fields).map((field) => {
    const counts = {complete: 0, unsourced: 0, missing: 0};
    for (const row of rows) counts[row.states[field]]++;
    return [field, Object.fromEntries(Object.entries(counts).map(([key, count]) => [key, {
      count, percent: rows.length ? Number((100 * count / rows.length).toFixed(2)) : 0,
    }]))];
  }));
}

function rank(rows, fields) {
  return [...rows].sort((a, b) => b.score - a.score || a.id.localeCompare(b.id)).slice(0, 50).map((row) => ({
    id: row.id, name: row.name, on_site: row.on_site, impressions: row.impressions, clicks: row.clicks,
    score: row.score, protected: row.protected, sources: row.sources,
    missing: Object.keys(fields).filter((key) => row.states[key] === 'missing'),
    unsourced: Object.keys(fields).filter((key) => row.states[key] === 'unsourced'),
  }));
}

export async function validateData() {
  const stores = await Promise.all([
    ...['official-facts', 'official-listings', 'source-records', 'performer-encyclopedia',
      'official-facts-extra', 'performer-profiles-extra', 'corrections'].map((dir) => readFolder(`data/${dir}`)),
    readJson('data/localization/performers-zh-tw.json'), readJson('data/localization/performer-profiles.json'),
    readFolder('data/movie-master'), readJson('data/search-index-v1.json'), readJson('data/display-overrides.json'),
  ]);
  const [official, listings, sources, encyclopedias, extraWorks, extraPeople, corrections, localization, profiles] = stores;
  const errors = stores.flatMap((store) => prohibitedFields(store));
  for (const [entries, fields] of [[extraWorks, workFields], [extraPeople, performerFields]]) {
    for (const [id, record] of Object.entries(entries)) {
      errors.push(...validateSupplement(record, id, fields).map((error) => `${id}: ${error}`));
      if (entries === extraWorks && protectedWork(id)) errors.push(`${id}: protected work`);
    }
  }
  for (const [id, record] of Object.entries(corrections)) {
    errors.push(...validateCorrection(record, id, workFields).map((error) => `${id}: correction ${error}`));
    if (protectedWork(id)) errors.push(`${id}: protected correction`);
  }
  if (errors.length) throw new Error(errors.join('\n'));
  return {official, listings, sources, encyclopedias, extraWorks, extraPeople, corrections, localization, profiles};
}

export async function audit({baseline = false} = {}) {
  const [data, cards, people, gsc, outcomes] = await Promise.all([
    validateData(), loadPublishedMovieCardCatalog(), loadPerformerCatalog(), readJson(gscPath),
    baseline ? {} : readOptional(`${reportDir}/fanza-check-results.json`),
  ]);
  if (baseline) Object.assign(data, {extraWorks: {}, extraPeople: {}, corrections: {}});
  const gscByPath = new Map(gsc.last_90d.pages.map((page) => [new URL(page.page).pathname.replace(/\/$/, ''), page]));
  const metrics = (href, on_site) => {
    const {impressions = 0, clicks = 0} = gscByPath.get(href.replace(/\/$/, '')) ?? {};
    return {on_site, impressions, clicks, score: on_site + Math.log2(1 + impressions) + 2 * Math.log2(1 + clicks)};
  };
  const loc = new Map(data.localization.performers.map((p) => [p.source_actor_id, p]));
  const profiles = new Map(data.profiles.profiles.map((p) => [p.source_actor_id, p]));
  const relations = new Map(people.ordered_performers_by_work.map((relation) => [relation.stable_movie_id, relation.performers]));
  const persons = new Map(people.performers.map((person) => [person.stable_performer_id, person]));
  const works = await Promise.all(cards.cards.map(async (card) => {
    const id = card.catalog_code;
    const old = data.official[id] ?? {};
    const source = data.sources[id] ?? {};
    const listings = data.listings[id] ?? {};
    const supplement = data.extraWorks[id] ?? {};
    const review = await readFile(`content/reviews/${id}.md`, 'utf8');
    const title = review.split(/^---\s*$/m)[1]?.match(/^sourceTitle:\s*(\S[^\r\n]*)/m)?.[1]?.trim().replace(/^(['"])(.*)\1$/, '$2');
    const localizedCast = (relations.get(card.stable_movie_id) ?? [])
      .map(({stable_performer_id}) => persons.get(stable_performer_id)?.display_name_zh_tw);
    const fields = workFacts(card, old, source, listings, supplement, title, localizedCast);
    const knownTypes = old.fetch_status === 'read' && (old.sources ?? []).some((source) => legacyGrade(source.url) === 'A')
      ? officialTypes([], old.title_ja ?? '') : [];
    if (knownTypes.length && !fields.work_types) fields.work_types = unverified(knownTypes);
    const types = [...new Set([...knownTypes, ...(fields.work_types?.filter(complete).flatMap(({value}) => value) ?? [])])];
    const minor = [old.title_ja, supplement.facts?.synopsis?.[0]?.value, ...(supplement.facts?.tags ?? []).map(({value}) => value),
      source.original_title_ja, title, source.description, ...(source.source_tags ?? [])].some((value) => minorTerms.test(JSON.stringify(value) ?? ''))
      || (outcomes[id]?.result ?? '').includes('學生／年齡');
    return {
      id, name: id, ...metrics(card.href, 1), protected: protectedWork(id), minor,
      types, uncredited: fields.credit_status.some(({value}) => value === 'uncredited'),
      verified_fields: Object.keys(workFields).filter((key) => fieldState(fields[key]) === 'complete'),
      sources: [...new Set((old.sources ?? []).map(({url}) => url))],
      states: Object.fromEntries(Object.keys(workFields).map((key) => [key, fieldState(fields[key])])),
    };
  }));
  for (const [id, local] of loc) if (!persons.has(id)) persons.set(id, {
    stable_performer_id: id, name_ja: local.name_ja, primary_display_name: local.display_name_zh_tw ?? local.name_ja ?? local.source_name,
    href: `/actresses/${id.replaceAll(/[.:]/g, '-')}/`, public_work_count: 0, display_name_zh_tw: local.display_name_zh_tw,
  });
  const performers = [...persons.values()].map((person) => {
    const id = person.stable_performer_id;
    const profile = profiles.get(id) ?? {};
    const local = loc.get(id) ?? {};
    const fields = personFacts(person, local, profile, data.extraPeople[id.replaceAll(/[.:]/g, '-')] ?? {});
    return {
      id, name: person.primary_display_name, ...metrics(person.href, person.public_work_count),
      sources: [...new Set([...(data.extraPeople[id.replaceAll(/[.:]/g, '-')]?.facts.sources ?? []).map(({source_url}) => source_url),
        profile.name_source?.url, profile.debut?.source?.url, profile.debut_work?.source?.url,
        ...(local.source_references ?? []).map(({url}) => url), ...(person.encyclopedia?.sources ?? []).map(({url}) => url)].filter(Boolean))],
      states: Object.fromEntries(Object.keys(performerFields).map((key) => [key, fieldState(fields[key])])),
    };
  });
  const headshots = people.performers.flatMap((person) => {
    const pic = person.encyclopedia?.headshot;
    return pic ? [{id: person.stable_performer_id, name: person.primary_display_name, src: pic.src,
      source_url: pic.source_url, fanza: fanza(pic.src) || fanza(pic.source_url)}] : [];
  });
  const additions = (data) => Object.fromEntries(Object.entries(data).map(([id, record]) => [
    id, Object.fromEntries(Object.entries(record.facts).map(([key, entries]) => [key, entries.length])),
  ]));
  const workCoverage = coverage(works, workFields);
  const peopleCoverage = coverage(performers, performerFields);
  const countValues = (section, key) => section[key].complete.count + section[key].unsourced.count;
  const sourceTitleAliases = data.localization.performers.flatMap((p) => p.aliases ?? [])
    .filter((alias) => alias.type === 'SOURCE_TITLE_ALIAS').length;
  const twMarketAliases = Object.values(data.extraPeople).flatMap((person) => person.facts.aliases ?? [])
    .filter(({value}) => value.type === 'tw_market').length;
  return {
    schema_version: 1, audited_on: today(), property: gsc.property, populations: {works: works.length, performers: performers.length},
    work_coverage: workCoverage, performer_coverage: peopleCoverage,
    top_works: rank(works, workFields), top_performers: rank(performers, performerFields),
    classifications: {
      compilation: works.filter(({types}) => types.includes('compilation')).map(({id}) => id),
      vr: works.filter(({types}) => types.includes('vr')).map(({id}) => id),
      unknown: works.filter(({types}) => !types.length).length,
      uncredited: works.filter(({uncredited}) => uncredited).map(({id, sources}) => ({id, sources})),
      needs_review: works.filter(({minor}) => minor).map(({id}) => id),
    },
    name_categories: {
      official_zh: countValues(workCoverage, 'title_official_zh') + countValues(peopleCoverage, 'name_official_zh'),
      tw_market: countValues(peopleCoverage, 'name_tw_market') + twMarketAliases,
      site_translation: countValues(workCoverage, 'title_site_translation') + countValues(peopleCoverage, 'name_site_translation'),
      source_title: countValues(workCoverage, 'title_source_title') + sourceTitleAliases,
    },
    source_title_aliases: sourceTitleAliases, supplemental_tw_market_aliases: twMarketAliases,
    headshots, additions: {works: additions(data.extraWorks), performers: additions(data.extraPeople)},
    correction_count: Object.values(data.corrections).reduce((sum, item) => sum + item.correction_history.length, 0),
    official_checks: Object.fromEntries(Object.entries(outcomes).map(([id, result]) => [id, result.result])),
    works,
  };
}

const md = (value) => String(value ?? '—').replaceAll('|', '\\|').replaceAll(/\r?\n/g, ' ');
function markdown(result, before) {
  const lines = ['# 全站資料完備盤點', '', `盤點日期 ${result.audited_on}。公開作品 ${result.populations.works} 部，女優 ${result.populations.performers} 位（公開目錄與在地化資料的聯集）。`, '',
    '分數 = 本站收錄部數 + log₂(1 + 90 日曝光) + 2 × log₂(1 + 90 日點擊)。作品收錄數為 1。GSC 依 canonical 路徑歸戶，基準沒有列出的頁取 0；同分按 ID 排序。', '',
    '有值且該欄所有已列值均有可核對逐欄來源才算已完備。未判定適用的選填欄位仍納入母體，百分比四捨五入至小數第二位。', ''];
  for (const [key, label, fields] of [['work_coverage', '作品', workFields], ['performer_coverage', '女優', performerFields]]) {
    lines.push(`## ${label}欄位覆蓋率`, '', '| 欄位 | 已完備（前 → 後） | 有值缺來源（前 → 後） | 缺（前 → 後） |', '| --- | ---: | ---: | ---: |');
    const format = (metric) => metric ? `${metric.count}（${metric.percent.toFixed(2)}%）` : '—';
    for (const [field, states] of Object.entries(result[key])) {
      const cells = Object.keys(states).map((state) => `${format(before?.[key]?.[field]?.[state])} → ${format(states[state])}`);
      lines.push(`| ${fields[field]} | ${cells.join(' | ')} |`);
    }
    lines.push('');
  }
  for (const [rows, title, fields] of [[result.top_works, '作品', workFields], [result.top_performers, '女優', performerFields]]) {
    lines.push(`## 熱門前 50 ${title}`, '', '| ID | 名稱 | 本站收錄 | 曝光 | 點擊 | 分數 | 缺 | 有值缺來源 |', '| --- | --- | ---: | ---: | ---: | ---: | --- | --- |');
    for (const row of rows) lines.push(`| ${row.id} | ${md(row.name)} | ${row.on_site} | ${row.impressions} | ${row.clicks} | ${row.score.toFixed(2)} | ${row.missing.map((key) => fields[key]).join('、') || '—'} | ${row.unsourced.map((key) => fields[key]).join('、') || '—'} |`);
    lines.push('');
  }
  lines.push('## 官方分類與人工待審', '',
    '類型依官方類型欄、明示標籤或日文原題的「総集編」「ベスト版」「BEST」與明示 VR 標記判定。既有官方原題若缺逐欄來源，類型可列盤點但該欄仍計有值缺來源。精選集／總集篇與 VR 可重疊，缺官方明示者歸未分類。無掛名只計成功讀取且明示未列演員的作品，來源讀取失敗或演員欄無狀態者保留未知。', '',
    ...[['精選集／總集篇', result.classifications.compilation], ['VR', result.classifications.vr],
      ['無掛名', result.classifications.uncredited.map(({id}) => id)], ['學生／年齡相關待審', result.classifications.needs_review]]
      .map(([label, ids]) => `- ${label} ${ids.length} 部。 ${ids.join('、') || '—'}`),
    `- 官方類型未分類 ${result.classifications.unknown} 部。`, '',
    '## 中文命名分類', '', ...Object.entries(result.name_categories).map(([key, count]) => `- ${key} ${before?.name_categories?.[key] ?? '—'} → ${count} 筆。`),
    `- tw_market 含 ${result.supplemental_tw_market_aliases} 筆本包補錄的台灣市場別名。`,
    `- source_title 含 ${result.source_title_aliases} 筆已有來源標題別名，其餘為保留來源站原文的作品標題。`, '',
    '## 女優肖像來源', '',
    '女優頁由 `src/components/PerformerEncyclopedia.astro` 輸出 `data/performer-encyclopedia/<route>.json` 的 `headshot.src`。檢查 src 與已記錄的 source_url，CC18 來源頁記錄不足以追溯其上游圖檔。', '',
    `直接使用或記錄 FANZA／DMM 上游的肖像 ${result.headshots.filter((pic) => pic.fanza).length} 筆。`, '',
    '| 女優 ID | 顯示名 | src | 已記錄來源 | FANZA／DMM |', '| --- | --- | --- | --- | --- |');
  for (const pic of result.headshots) lines.push(`| ${pic.id} | ${md(pic.name)} | ${pic.src} | ${pic.source_url} | ${pic.fanza ? '是' : '—'} |`);
  lines.push('', '## 補充資料與更正', '');
  for (const [scope, rows] of Object.entries(result.additions)) {
    const totals = {};
    for (const row of Object.values(rows)) for (const [key, count] of Object.entries(row)) totals[key] = (totals[key] ?? 0) + count;
    lines.push(`- ${scope === 'works' ? '作品' : '女優'} ${Object.keys(rows).length} 筆實體。 ${Object.entries(totals).map(([key, count]) => `${workFields[key] ?? performerFields[key]} ${count}`).join('、') || '無新增事實'}。`);
  }
  lines.push(`- 更正紀錄 ${result.correction_count} 筆。`, '');
  const checkCounts = {};
  for (const status of Object.values(result.official_checks)) checkCounts[status] = (checkCounts[status] ?? 0) + 1;
  for (const [status, count] of Object.entries(checkCounts)) lines.push(`- FANZA 台灣直連 ${status} ${count} 部。`);
  lines.push('', '## 作品數措辭', '',
    '- 女優一般頁 meta 與已發布作品區改為「本站收錄」。演員索引卡補上同一口徑。',
    '- 百科摘要、年表導引與目錄頁改為「本站目錄」刊載筆數，包含目錄引用的站外作品。',
    '- 檢查女優 Person JSON-LD、作品頁演員時間軸及列表；作品頁原先已標本站收錄範圍。女優目錄的「完整作品目錄」仍出現在 title、H1 和導覽，其字面沒有數字，列為凍結用語。', '');
  return lines.join('\n');
}

function researchQueue(result, outcomes) {
  const lines = ['# 深挖清單', '',
    '每題可獨立貼給網路研究工具。這是資料蒐集，不是要你評斷網站正版或盜版。',
    '',
    '規則：',
    ...RESEARCH_RULES_BULLETS.map((item) => `- ${item}`),
    '',
    `無掛名歸戶請用表格：題號｜番號｜女優日文名｜女優中文名｜來源網址｜一致家數｜另有說法。其他題請用：${FIELD_TABLE_COLUMNS}。${MISSING_RESEARCH_DATA_RULE}禁止調查真實姓名、住址或私人帳號。`, ''];
  let count = 0;
  const links = (urls) => [...new Set(urls)].filter(Boolean).map((url) => `<${url}>`).join('、') || '本包未開啟可核對的官方網址';
  const question = (id, name, fields, known, checked, standard, note = '') => {
    count++;
    lines.push(`### ${id} ${name === id ? '' : name}`.trim(), '',
      `請查核 ${name}（${id}）的${fields}。`, '',
      `- 已知官方資料　${known}。`,
      `- 已核查或有留存紀錄的網址　${links(checked)}。`,
      `- 查核依據　${standard}。逐欄附來源網址、核對日與來源等級。`,
      ...(note ? [`- 查核紀錄　${note}。`] : []), '');
  };
  lines.push('## 熱門女優', '');
  for (const person of result.top_performers) {
    const keys = [...person.missing, ...person.unsourced].filter((key) => !['timeline', 'sources'].includes(key));
    if (!keys.length) continue;
    const known = Object.keys(performerFields).filter((key) => !keys.includes(key) && !['timeline', 'sources'].includes(key));
    const official = person.sources.filter((url) => legacyGrade(url) === 'A');
    const newlyChecked = result.additions.performers[person.id.replaceAll(/[.:]/g, '-')];
    const extra = person.id === 'cc18.tv:actor:41229' ? ['https://www.styley.site/performer/itoi_ruka/']
      : person.id === 'cc18.tv:actor:44598' ? ['https://jkface.net/profile/6040236'] : [];
    question(person.id, person.name, keys.map((key) => performerFields[key]).join('、'),
      known.length ? `已具逐欄證據的欄位為${known.map((key) => performerFields[key]).join('、')}` : '現有官方證據未能逐欄核對',
      [...official, ...extra], PERFORMER_STANDARD,
      person.id === 'cc18.tv:actor:22084' ? '出道日期資料互有出入，請比對本人公開說法與片商正確版本及日期類型'
        : newlyChecked ? '本次已直連核對部分欄位，其餘未錄' : '歷史來源是否仍有效待重核');
  }
  lines.push('## 作品補查', '');
  const targetFields = ['label', 'synopsis', 'tags', 'cover', 'official_page', 'fanza_page', 'distribution_start',
    'dvd_runtime', 'streaming_runtime', 'editions', 'included_in', 'work_types', 'dvd_code', 'fanza_code'];
  const inScope = new Set([...result.top_works.map(({id}) => id), ...Object.keys(outcomes)]);
  for (const work of result.works) {
    if (!inScope.has(work.id) || work.uncredited) continue;
    const keys = targetFields.filter((key) => work.states[key] !== 'complete');
    const tried = outcomes[work.id];
    if (!keys.length && !tried?.result.includes('矛盾')) continue;
    const source = work.sources.filter((url) => legacyGrade(url) === 'A');
    const checked = [...(tried ? [tried.endpoint] : []), ...(tried?.checked ?? []).map(({url}) => url), ...source];
    const found = work.verified_fields.slice(0, 8).map((key) => workFields[key]).join('、');
    const status = tried?.result ?? '本包沒有直連核查該作品';
    const geo = status.includes('沒有核對到精確品番') ? '可能需日本 IP，先確認 CID 前綴與商品是否在 FANZA 影片區' : '';
    question(work.id, work.id, keys.map((key) => workFields[key]).join('、') || '官方來源矛盾欄位',
      found ? `可追溯欄位為${found}` : '待取得逐欄官方證據', checked,
      WORK_STANDARD,
      [status, geo, work.protected ? '保留／對照作品，僅盤點' : '',
        work.minor ? '含學生／年齡相關用語，只交人工待審' : ''].filter(Boolean).join('；'));
  }
  lines.push('## 無掛名作品', '');
  for (const {id, sources} of result.classifications.uncredited) {
    const tried = outcomes[id];
    question(id, id, ATTRIBUTION_FIELD_LABEL, '現有官方資料成功讀取並記為未列演員，暫無歸戶',
      [...sources.filter((url) => legacyGrade(url) === 'A'), ...(tried?.checked ?? []).map(({url}) => url)],
      ATTRIBUTION_STANDARD,
      [tried?.result, tried?.result.includes('沒有核對到精確品番') ? '可能需日本 IP，先確認 CID' : '',
        ATTRIBUTION_NOTE].filter(Boolean).join('；'));
  }
  lines.splice(2, 0, `共 ${count} 題，每題以一位女優或一部作品為單位。`, '');
  const text = lines.join('\n');
  assertResearchPromptText(text, 'deep-research-queue.md');
  return text;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const baseline = process.argv.includes('--before');
  const result = await audit({baseline});
  await mkdir(reportDir, {recursive: true});
  const path = `${reportDir}/data-completeness-audit`;
  if (baseline) {
    await writeFile(`${path}-before.json`, JSON.stringify(result, null, 2) + '\n');
  } else {
    const [before, outcomes] = await Promise.all([
      readOptional(`${path}-before.json`), readOptional(`${reportDir}/fanza-check-results.json`),
    ]);
    await writeFile(`${path}.json`, JSON.stringify(result, null, 2) + '\n');
    await writeFile(`${path}.md`, markdown(result, before));
    await writeFile(`${reportDir}/deep-research-queue.md`, researchQueue(result, outcomes));
  }
  console.log(JSON.stringify(result.populations));
}
