// Read-only title inventory. Only --write writes reviewer artifacts under reports/.
import {readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {load} from 'cheerio';
import {cleanWorkSourceTitle, workDisplayTitles} from '../../src/lib/work-display-titles.mjs';
import {controlWorkIds} from '../../src/lib/control-group.mjs';
import {isExcluded} from '../../src/lib/exclusions.mjs';

const retained = new Set(['WAAA-699', 'CEAD-763', 'ORECS-725', 'TKG-003', 'TKG-004']);
// Character hints flag review candidates only; never translate or change a source.
export const simplifiedHints = '这来为与个们时实发后说对过还让会无从开关爱气见长东门车马龙书学国万画体内处头当变动轻点语乐难间线网观现梦亲岁总强欢娇单样带双乱闪认师导沦员荡骗搅烂恶矫';
const minorPattern = /國小|国小|國中|国中|小[學学]生|中[學学]生|高校生|女子[校高]生|高中|未[滿満]\s*18|(?<![a-z0-9])(?:JK|JC|JS)(?![a-z0-9])|J[●○〇]/iu;
const han = /\p{Script=Han}/u;
const kana = /[\p{Script=Hiragana}\p{Script=Katakana}]/u;
const normalized = (s) => String(s ?? '').normalize('NFKC').replace(/\s+/gu, '').toLowerCase();

export function titleIssues({id, title, titleJa, performerNames = []}) {
  const value = cleanWorkSourceTitle(id, title);
  if (!value) return ['missing'];
  if (normalized(value).replaceAll('-', '') === normalized(id).replaceAll('-', '')) return ['code-only'];
  const issues = [];
  if (titleJa && normalized(value) === normalized(titleJa)) issues.push('same-as-ja');
  let withoutNames = value;
  for (const name of performerNames.filter(Boolean).sort((a, b) => b.length - a.length)) {
    withoutNames = withoutNames.replaceAll(name, '');
  }
  if (kana.test(withoutNames)) issues.push('kana-outside-cast');
  if (!han.test(value)) issues.push('no-han');
  if ([...value].some((c) => simplifiedHints.includes(c))) issues.push('simplified-hint');
  // Known grammatical problems are review hints, not a judgement about the film.
  if (/年下M男君食誘惑|肛門責的|^油狂(?:\s|$)|白昼少/u.test(value)) issues.push('wording-review');
  return issues;
}

export function minorEvidence(official = {}, extra = {}, source = {}) {
  const officialValues = [official.title_ja, official.synopsis, official.description, ...(official.tags ?? [])];
  for (const key of ['title_ja', 'synopsis', 'tags']) {
    for (const entry of extra.facts?.[key] ?? []) {
      if (entry.source_grade === 'A') officialValues.push(...[entry.value].flat());
    }
  }
  if (officialValues.some((s) => minorPattern.test(String(s ?? '').normalize('NFKC')))) return 'official-minor';
  if ([source.title, source.description, ...(source.source_tags ?? [])].some((s) => minorPattern.test(String(s ?? '').normalize('NFKC')))) return 'source-age-review';
  return '';
}

const json = (path, fallback = {}) => existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : fallback;
const files = (path, ext) => existsSync(path) ? readdirSync(path).filter((s) => s.endsWith(ext)).sort() : [];
const scalar = (front, key) => {
  const raw = front.match(new RegExp(`^${key}:\\s*([^\\r\\n]+)$`, 'm'))?.[1]?.trim();
  if (!raw || raw === 'null') return '';
  if (raw.startsWith('"')) return JSON.parse(raw);
  return raw.replace(/^'|'$/gu, '');
};
const headingFor = (r, override) => {
  const sourceTitle = override.source_title ?? r.sourceTitle;
  const readable = /[\u3400-\u9fff]/u.test(sourceTitle) && !/[\u3041-\u3096\u30a1-\u30fa]/u.test(sourceTitle) && sourceTitle.length <= 36;
  return override.heading ?? (r.editorialFormat === 'selection-analysis-v1' ? r.workTitle || r.title : undefined)
    ?? (r.workTitle || r.displayShortTitle || (readable ? sourceTitle : r.title.replace(new RegExp(`^${r.id}\\s*[｜|:：-]?\\s*`, 'i'), '').trim()));
};

export function inventory(root = process.cwd()) {
  const at = (p) => resolve(root, p);
  const overrides = json(at('data/display-overrides.json')).works ?? {};
  const beforeOverrides = JSON.parse(execFileSync('git', ['show', 'origin/main:data/display-overrides.json'], {cwd: root, encoding: 'utf8'})).works ?? {};
  const reviews = new Map(files(at('content/reviews'), '.md').map((file) => {
    const raw = readFileSync(at(`content/reviews/${file}`), 'utf8');
    const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/u);
    if (!match) throw new Error(`Invalid review frontmatter: ${file}`);
    const r = Object.fromEntries(['id', 'status', 'sourceTitle', 'title', 'seoTitle', 'socialTitle', 'workTitle', 'displayShortTitle', 'editorialFormat', 'originalTitleJa', 'officialTitleJa'].map((key) => [key, scalar(match[1], key)]));
    return [r.id, {...r, bodyHan: (match[2].match(/\p{Script=Han}/gu) ?? []).length}];
  }));
  const sources = new Map(files(at('data/source-records'), '.json').map((file) => {
    const s = json(at(`data/source-records/${file}`)); return [s.id, s];
  }));
  const rows = [];
  for (const id of [...new Set([...sources.keys(), ...reviews.keys()])].sort()) {
    const s = sources.get(id) ?? {};
    const r = reviews.get(id);
    const official = json(at(`data/official-facts/${id}.json`));
    const extra = json(at(`data/official-facts-extra/${id}.json`));
    const master = json(at(`data/movie-master/${id.toLowerCase()}.json`));
    const titleJa = r?.originalTitleJa || r?.officialTitleJa || official.title_ja || s.original_title_ja || '';
    const names = [...(s.actress ?? []), ...(official.performers_ja ?? []), ...(s.source_relations?.performers ?? []).map((p) => p.source_name)];
    const before = beforeOverrides[id]?.source_title ?? s.title ?? r?.sourceTitle ?? '';
    const after = overrides[id]?.source_title ?? s.title ?? r?.sourceTitle ?? '';
    const reviewInput = (o) => ({id, sourceTitle: o[id]?.source_title ?? s.title ?? r?.sourceTitle, heading: headingFor(r, o[id] ?? {}), title: r.title, seoTitle: r.seoTitle, titleJa});
    const publicPage = r?.status === 'published' && !isExcluded(id);
    const htmlPath = at(`dist/works/${id.toLowerCase()}/index.html`);
    const rendered = publicPage && existsSync(htmlPath) ? load(readFileSync(htmlPath, 'utf8')) : null;
    const beforeDisplay = r ? workDisplayTitles(reviewInput(beforeOverrides)) : null;
    const afterDisplay = r ? workDisplayTitles(reviewInput(overrides)) : null;
    rows.push({id, status: r?.status ?? 'source-only', public_page: publicPage,
      protected: controlWorkIds.has(id) ? 'control' : retained.has(id) ? 'retained' : '',
      skip: minorEvidence(official, extra, s),
      before, after, source_url: s.source_url ?? '',
      before_issues: titleIssues({id, title: before, titleJa, performerNames: names}),
      after_issues: titleIssues({id, title: after, titleJa, performerNames: names}),
      before_visible: Boolean(publicPage && beforeDisplay?.zhTitle), after_visible: Boolean(publicPage && afterDisplay?.zhTitle),
      display_reason: afterDisplay?.reason ?? '',
      rendered_zh: rendered ? rendered('.zh-source-title b').text() : null,
      heading_changed: r ? headingFor(r, beforeOverrides[id] ?? {}) !== headingFor(r, overrides[id] ?? {}) : false,
      body_han: r?.bodyHan ?? 0,
      translated_field: s.translated_title_zh_tw ?? null,
      supplement_title_fields: Object.keys(extra.facts ?? {}).filter((key) => key.startsWith('title_')),
      master_source_matches: master.source ? master.source.source_title === s.title : null,
      review_source_matches: r && s.title ? r.sourceTitle === s.title : null,
    });
  }
  const publicRows = rows.filter((r) => r.public_page);
  const summary = (stage) => ({
    source_records: sources.size, review_records: reviews.size, public_pages: publicRows.length,
    source_title_present: rows.filter((r) => sources.has(r.id) && r[stage]).length,
    explicit_translated_field: rows.filter((r) => r.translated_field).length,
    chinese_title_candidates: rows.filter((r) => r[stage] && !r[`${stage}_issues`].some((s) => ['missing', 'code-only', 'same-as-ja', 'no-han'].includes(s))).length,
    visible_chinese_title_lines: publicRows.filter((r) => r[`${stage}_visible`]).length,
    simplified_hints: rows.filter((r) => r[`${stage}_issues`].includes('simplified-hint')).length,
    quality_review_hints: rows.filter((r) => r[`${stage}_issues`].length).length,
  });
  return {schema_version: 1, before: summary('before'), after: summary('after'), rows};
}

const cell = (s) => String(s ?? '').replaceAll('|', '\\|').replace(/[\r\n]+/gu, ' ');
export function report(result) {
  const {rows, before, after} = result;
  const changed = rows.filter((r) => r.before !== r.after);
  const lines = ['# pkg26 中文片名覆蓋與品質盤點', '',
    '盤點日：2026-12-10（台北）。範圍包含全部 source-records 與 review（含草稿、既有排除頁只讀）；公開頁另計。這是來源片名覆蓋，不宣稱均為官方中文名或台灣最常見譯名。', '',
    '## 實際渲染路徑', '',
    '`src/pages/works/[id].astro` → `workDisplayTitles()`：`display-overrides.works[id].source_title` → `source-records.title` → review `sourceTitle`。中文片名行與 Article.alternateName 使用同一結果。', '',
    '`translated_title_zh_tw` 全空，但目前不供這行使用；Movie Master 的同名欄只參與卡片 fallback。`official-facts.title_ja` 是日文原題，不能當中文譯名；`official-facts-extra` 的 title_official_zh／title_site_translation／title_source_title 已有資料欄位，但 WorkPublicProfile 尚未渲染這三項。本包不改接線或 title/H1 組成邏輯。', '',
    '## 前後覆蓋', '', '| 指標 | 前 | 後 |', '|---|---:|---:|',
    ...Object.keys(before).map((key) => `| ${key} | ${before[key]} | ${after[key]} |`), '',
    'chinese_title_candidates 僅代表有漢字、非純番號／已知同日文原題；不是人工品質合格數。假名在已知演員名內不列殘留日文；簡體提示用有限字表，語病提示用人工確認的局部模式。全部作品逐筆列在附表，未命中不等於已證明自然流暢或符合市場多數。', '',
    '## 本次新增與修正', '',
    '新增中文譯名：0。來源欄沒有空白或純番號。沒有查到可直接採用的新台灣市場譯名，不自行翻譯、補造或把來源標題冒充官方中文片名。既有來源事實與前台片名均保留；未新增又譯。', '',
    '| 番號 | 修正前 | 修正後 | 依據 |', '|---|---|---|---|',
    ...changed.map((r) => `| ${r.id} | ${cell(r.before)} | ${cell(r.after)} | [既有來源紀錄](${r.source_url})；只轉繁體字，不主張市場多數；網路公開資料整理，來源 1 家 |`), '',
    '來源 URL 可由 repo 既存紀錄查核。本次盤點未核對市場用法頻率。', '',
    '## 品質候選與未改原因', '',
    '下列為需要後續來源查核的提示。簡體候選若改資料會連動既有 H1，依工單只列報告。混合日文、殘留語病未找到可採用的市場譯名，維持現況；不以模型自行改譯。', '',
    '| 番號 | 提示 | 處理 |', '|---|---|---|',
    ...rows.filter((r) => r.after_issues.length).map((r) => `| ${r.id} | ${r.after_issues.join('、')} | ${r.protected || r.skip || (r.id === 'NSFS-513' ? '轉繁體會改 H1，凍結候選' : '待公開來源確認譯法／語意')} |`), '',
    'SUJI-325 為日文／遮蔽字來源題，不能因含漢字算成中文品質合格；語意待人工判定，本包不補寫。NSFS-513 完整轉繁體屬正字候選，須先核准 H1 影響。對台灣最常見譯法未做全市場調查，不能把一家來源宣稱為多數。', '',
    '## 跳過與保留', '',
    '`official-minor`：既有 A 級官方原文／標籤有明確年齡或學段字面；只列番號，不補寫。`source-age-review`：只有來源站出現字面，僅暫緩本包修改，不推定真實年齡，也不擴大排除。泛稱學生／大學生／制服、親屬稱謂不列此類。', '',
    '| 類別 | 番號 |', '|---|---|',
    ...['official-minor', 'source-age-review'].map((kind) => `| ${kind} | ${rows.filter((r) => r.skip === kind).map((r) => r.id).join('、') || '無'} |`),
    `| control（docs/upgrade-2026-11-29/groups.json） | ${[...controlWorkIds].sort().join('、')} |`,
    `| retained | ${[...retained].sort().join('、')} |`, '',
    '## 全量逐筆盤點', '',
    '保留與待審作品不重錄原題；其他標題可由附帶 JSON 與既有 source-records 追溯。`duplicate` 代表已與標題重複而隱藏額外片名行，不代表缺資料；`student` 是現有顯示層規則，本包沒有放寬或擴大。', '',
    '| 番號 | 狀態 | 公開頁 | 中文片名行（前→後） | 顯示原因 | 保留／待審 | 品質提示（後） |',
    '|---|---|---|---|---|---|---|',
    ...rows.map((r) => `| ${r.id} | ${r.status} | ${r.public_page ? '是' : '否'} | ${Number(r.before_visible)}→${Number(r.after_visible)} | ${r.display_reason || '顯示'} | ${[r.protected, r.skip].filter(Boolean).join('、')} | ${r.after_issues.join('、')} |`), '',
    '## 再現與驗收', '',
    '`node scripts/data/audit-zh-titles.mjs --write` 產生本檔及 JSON；`--check` 檢查結果一致、修改未觸及保留／待審作品、H1 投影未變、已建置中文片名行符合資料。需先完成 build，並在資料變更前後各建置比對凍結欄位。亦應逐項核對實際渲染資料。', ''];
  return lines.join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const result = inventory();
  for (const row of result.rows) {
    if (row.before !== row.after && (row.protected || row.skip || row.heading_changed)) throw new Error(`${row.id}: frozen work/title changed`);
    if (row.public_page && row.rendered_zh === null) throw new Error(`${row.id}: build output missing`);
    if (row.public_page && Boolean(row.rendered_zh) !== row.after_visible) throw new Error(`${row.id}: rendered title visibility mismatch`);
    if (row.public_page && row.rendered_zh && row.rendered_zh !== cleanWorkSourceTitle(row.id, row.after)) throw new Error(`${row.id}: rendered title mismatch`);
  }
  const directory = 'reports/codex-20261210';
  const safeRows = result.rows.map((row) => row.protected || row.skip
    ? {...row, before: null, after: null, rendered_zh: null, source_url: null}
    : row);
  const outputs = [[`${directory}/pkg26-zh-titles.json`, JSON.stringify({...result, rows: safeRows}, null, 2) + '\n'], [`${directory}/pkg26-zh-titles.md`, report(result)]];
  if (process.argv.includes('--write')) {
    mkdirSync(directory, {recursive: true});
    for (const [path, content] of outputs) writeFileSync(path, content, 'utf8');
  } else if (process.argv.includes('--check')) {
    for (const [path, content] of outputs) if (!existsSync(path) || readFileSync(path, 'utf8') !== content) throw new Error(`${path}: inventory changed; rerun --write`);
  }
  console.log(JSON.stringify({before: result.before, after: result.after}, null, 2));
}
