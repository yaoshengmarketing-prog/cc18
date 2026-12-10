import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {PUBLIC_WEB_ATTRIBUTION, VARIANT_LABEL} from '../scripts/data/data-completeness-model.mjs';
import {removeTempTree} from '../scripts/lib/remove-temp-tree.mjs';
import {
  cleanUrl, importPerformerAnswers, isNotFound, mergeFacts, parseAnswerCell, parseDateHead, parseQuestionHeader, parseResearchAnswers, parseSources,
  rowsToIncomingFacts, sameValue, shapeValue,
} from '../scripts/data/import-research-answers.mjs';

const newHeader = '題號｜番號或女優日文名｜中文名｜答案｜來源網址｜一致家數｜另有說法';
const importer = fileURLToPath(new URL('../scripts/data/import-research-answers.mjs', import.meta.url));

test('accepts an unparenthesized actor ID in a legacy question header', () => {
  assert.deepEqual(parseQuestionHeader('cc18.tv:actor:189 測試名'), {
    kind: 'performer', name: '測試名', source_actor_id: 'cc18.tv:actor:189', id: 'cc18-tv-actor-189',
  });
});

test('new-table conflicts without an official answer use the larger agreement count', () => {
  const entry = (value, agreement_count) => ({value, agreement_count, source_grade: 'C',
    source_url: 'https://example.com/test', verified_at: '2026-12-07', attribution: PUBLIC_WEB_ATTRIBUTION});
  const previous = {director: [entry('TEST-FIRST', 1)]};
  const incoming = {director: [entry('TEST-MAJORITY', 3)]};
  const {facts} = mergeFacts(previous, incoming, {newTable: true});
  assert.equal(facts.director.length, 1);
  assert.equal(facts.director[0].value, 'TEST-MAJORITY');
  assert.deepEqual(facts.director[0].variants, [{...previous.director[0], label: VARIANT_LABEL}]);
  assert.deepEqual(mergeFacts(facts, previous, {newTable: true}).facts, facts);
});

test('imports batches 20–23 with one command and keeps protected, unresolved and placeholder rows out', async () => {
  const root = mkdtempSync(join(tmpdir(), 'cc18-pkg24-'));
  const save = (file, content) => {
    const path = join(root, file);
    mkdirSync(dirname(path), {recursive: true});
    writeFileSync(path, typeof content === 'string' ? content : JSON.stringify(content));
    return path;
  };
  const read = (file) => readFileSync(join(root, file), 'utf8');
  const table = (file, lines) => save(file, [newHeader, ...lines].join('\n'));
  const performer = 'data/performer-profiles-extra/cc18-tv-actor-101.json';
  const work = 'data/official-facts-extra/TEST-101.json';
  const source = 'https://example.com/test（C）';
  try {
    const map = save('map.json', {questions: {1: {id: 'cc18-tv-actor-999'}, 2: {id: 'cc18-tv-actor-102'}}});
    save('data/search-index-v1.json', {performers: [
      {stable_actor_id: 'cc18.tv:actor:103', name_ja: 'TEST-SEARCH'},
      {stable_actor_id: 'cc18.tv:actor:104', name_ja: 'TEST-AMBIGUOUS'},
    ]});
    const seed = (id, field, value) => ({schema_version: 1, id, facts: {
      [field]: [{value, source_url: 'https://example.com/official', source_grade: 'A', verified_at: '2026-12-06'}],
    }});
    save(performer, seed('cc18-tv-actor-101', 'debut_work', 'TEST-100'));
    save(work, seed('TEST-101', 'series', 'TEST-OFFICIAL-SERIES'));
    save('data/performer-profiles-extra/cc18-tv-actor-105.json', seed('cc18-tv-actor-105', 'name_ja', 'TEST-AMBIGUOUS'));
    save('data/performer-profiles-extra/cc18-tv-actor-106.json', seed('cc18-tv-actor-106', 'name_ja', 'TEST-EXTRA'));
    const debut = table('synth-20.md', [
      `1-出道作｜TEST-NAME（cc18.tv:actor:101）｜TEST-ZH｜TEST-101｜${source}｜2｜TEST-102`,
      `1-出道日｜TEST-NAME（cc18.tv:actor:101）｜TEST-ZH｜2024-09-20｜${source}｜1｜無`,
      `2-出道作｜TEST-MAP｜TEST-ZH｜TEST-103｜${source}｜1｜無`,
      `3-出道作｜TEST-SEARCH｜TEST-ZH｜TEST-104｜${source}｜1｜無`,
      `4-出道作｜TEST-AMBIGUOUS｜TEST-ZH｜TEST-105｜${source}｜1｜無`,
      `5-出道作｜TEST-MISSING｜TEST-ZH｜TEST-106｜${source}｜1｜無`,
      `6-出道作｜TEST-EXTRA｜TEST-ZH｜TEST-107｜${source}｜1｜無`,
      `7-出道作｜TEST-NAME（cc18.tv:actor:107）｜TEST-ZH｜找不到｜${source}｜1｜無`,
    ]);
    const timeline = table('synth-21.md', [
      `1-改名紀錄｜TEST-NAME（cc18.tv:actor:101）｜TEST-ZH｜TEST-OLD → TEST-NAME｜${source}｜1｜無`,
      `1-專屬片商變遷｜TEST-NAME（cc18.tv:actor:101）｜TEST-ZH｜2024-09 TEST-STUDIO 專屬；2026-08 結束專屬｜${source}｜1｜無`,
      `1-引退／復出｜TEST-NAME（cc18.tv:actor:101）｜TEST-ZH｜2026-08-18 TEST-STATUS｜${source}｜1｜無`,
      `2-引退／復出｜TEST-MAP｜TEST-ZH｜TEST-STATUS（2026-08-18）｜${source}｜1｜無`,
      `3-改名紀錄｜TEST-SEARCH｜TEST-ZH｜無｜${source}｜1｜無`,
      `3-引退／復出｜TEST-SEARCH｜TEST-ZH｜TEST-STATUS（私人帳號）｜${source}｜1｜無`,
    ]);
    const series = table('synth-22.md', [
      `1｜TEST-101｜TEST-ZH（cc18.tv:actor:101）｜TEST-SERIES（前作 TEST-100）｜${source}｜3｜TEST-SERIES-ALT`,
      `1｜TEST-102｜TEST-ZH｜無系列｜${source}｜1｜無`,
      `1｜WAAA699｜TEST-ZH｜TEST-SERIES｜${source}｜1｜無`,
      `1｜APNS-423｜TEST-ZH｜TEST-SERIES｜${source}｜1｜無`,
      `1｜TEST-103｜TEST-ZH｜TEST-SERIES（ＪＫ）｜${source}｜1｜無`,
    ]);
    const director = table('generic.md', [
      `1-導演｜TEST-101｜TEST-ZH｜TEST-DIRECTOR｜${source}｜1｜找不到`,
      `1-導演｜TEST-104｜TEST-ZH｜TEST-DIRECTOR（本名）｜${source}｜1｜無`,
      `1-出道作｜TEST-NAME（cc18.tv:actor:101）｜TEST-ZH｜TEST-100｜${source}｜1｜TEST-108`,
    ]);
    const run = (files, ...flags) => JSON.parse(execFileSync(process.execPath, [importer, `--answers=${files}`,
      `--root=${root}`, `--map=${map}`, '--verified-at=2026-12-07', ...flags], {encoding: 'utf8'}));
    const files = [debut, timeline, series, director].join(',');
    const before = read(work);
    assert.equal(run(files, '--dry-run').batches[2].work.totals.written, 1);
    assert.equal(read(work), before);
    assert.equal(existsSync(join(root, 'data/performer-profiles-extra/cc18-tv-actor-102.json')), false);

    const result = run(files);
    assert.deepEqual(result.batches[0].unresolved.map(({number, reason}) => [number, reason]), [[4, 'performer_id'], [5, 'performer_id']]);
    assert.equal(result.batches[1].totals.private_blocked, 1);
    assert.equal(result.batches[2].work.totals.protected_skipped, 1);
    assert.equal(result.batches[2].work.totals.pending_review, 2);
    assert.equal(result.batches[3].work.totals.private_blocked, 1);
    const facts = JSON.parse(read(performer)).facts;
    assert.deepEqual(Object.fromEntries(Object.entries(facts).map(([field, entries]) => [field, entries[0].value])), {
      debut_work: 'TEST-100', debut: '2024-09-20', name_change: 'TEST-OLD → TEST-NAME',
      exclusive_studio: '2024-09 TEST-STUDIO 專屬；2026-08 結束專屬', status: 'TEST-STATUS', status_date: '2026-08-18',
    });
    assert.deepEqual(facts.debut_work[0].variants.map((variant) => variant.value), ['TEST-101', 'TEST-102', 'TEST-108']);
    assert.equal(facts.debut_work[0].variants[0].agreement_count, 2);
    for (const [id, value] of [[102, 'TEST-103'], [103, 'TEST-104'], [106, 'TEST-107']]) {
      const record = JSON.parse(read(`data/performer-profiles-extra/cc18-tv-actor-${id}.json`));
      assert.equal(record.facts.debut_work[0].value, value);
      if (id === 102) assert.equal(record.facts.status_date[0].value, '2026-08-18');
    }
    for (const id of [104, 107, 999]) assert.equal(existsSync(join(root, `data/performer-profiles-extra/cc18-tv-actor-${id}.json`)), false);
    const workFacts = JSON.parse(read(work)).facts;
    assert.equal(workFacts.series[0].value, 'TEST-OFFICIAL-SERIES');
    assert.deepEqual(workFacts.series[0].variants.map((variant) => variant.value), ['TEST-SERIES', 'TEST-SERIES-ALT']);
    assert.equal(workFacts.series[0].variants[0].note, '前作 TEST-100');
    assert.equal(workFacts.series[0].variants[0].label, VARIANT_LABEL);
    assert.equal(workFacts.series[0].variants[0].agreement_count, 3);
    assert.equal(workFacts.director[0].value, 'TEST-DIRECTOR');
    assert.equal(workFacts.director[0].attribution, PUBLIC_WEB_ATTRIBUTION);
    assert.equal(workFacts.director[0].variants, undefined);
    for (const id of ['TEST-102', 'TEST-103', 'TEST-104', 'WAAA-699', 'APNS-423']) {
      assert.equal(existsSync(join(root, `data/official-facts-extra/${id}.json`)), false);
    }
    assert.equal(existsSync(join(root, 'data/official-facts')), false);
    const repeated = run(files).batches;
    assert.deepEqual(repeated.flatMap((batch) => batch.work ? [batch.performer.totals.written, batch.work.totals.written] : [batch.totals.written]), [0, 0, 0, 0, 0, 0]);
    assert.deepEqual(JSON.parse(read(work)).facts, workFacts);

    const explicit = table('generic.md', [`1｜TEST-101｜TEST-ZH｜TEST-DIRECTOR｜${source}｜1｜無`]);
    assert.equal(run(explicit, '--question-type=director', '--dry-run').work.totals.written, 0);
  } finally {
    await removeTempTree(root);
  }
});

const fixture = `# **CC18 深挖批次**

## **題 1｜測試女優（189）**

| 題號 | 答案 | 來源網址 | 一致家數 |
| --- | --- | --- | --- |
| 1-羅馬拼音 | Hatano Yui；又寫 Yui Hatano | https\\://www\\.t-powers.co.jp/talent/hatano/?utm_source=chatgpt.com（A）；https\\://example.com/c?utm_source=chatgpt.com（C） | 2 |
| 1-官方中文主名 | 找不到 | 無 | 無 |
| 1-臀圍 | 103 cm；另有舊資料記載 85 cm | https\\://www\\.t-powers.co.jp/talent/hatano/?utm_source=chatgpt.com（A）；https\\://friday.example.com/old（C，舊值） | 1 |
| 1-台灣市場中文主名 | 波多野結衣 | example.com.tw（B） | 1 |
`;

test('cleans escaped urls, tracking parameters and domain-only sources', () => {
  assert.equal(cleanUrl('https\\://www\\.t-powers.co.jp/talent/x/?utm_source=chatgpt.com'), 'https://www.t-powers.co.jp/talent/x/');
  assert.equal(cleanUrl('example.com.tw'), 'https://example.com.tw');
  assert.deepEqual(parseSources('https\\://a.example/x（A）；https\\://b.example/y（C，舊值）'), [
    {url: 'https://a.example/x', grade: 'A', note: ''},
    {url: 'https://b.example/y', grade: 'C', note: '舊值'},
  ]);
  assert.equal(isNotFound('找不到'), true);
  assert.equal(sameValue('波多野 結衣', '波多野結衣'), true);
  assert.equal(sameValue('103 cm', 103), true);
});

test('parses a research table and skips 找不到 rows', () => {
  const [question] = parseResearchAnswers(fixture);
  assert.equal(question.id, 'cc18-tv-actor-189');
  assert.equal(question.rows.length, 4);
  assert.equal(question.rows.filter((row) => row.label === '官方中文主名')[0].answer, '找不到');
});

test('keeps existing A values and stores conflicting research as variants', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'cc18-import-answers-'));
  try {
    const path = join(dir, 'data/performer-profiles-extra/cc18-tv-actor-189.json');
    mkdirSync(dirname(path), {recursive: true});
    writeFileSync(path, `${JSON.stringify({
      schema_version: 1,
      id: 'cc18-tv-actor-189',
      facts: {
        name_romaji: [{value: 'KAEDE FUA', source_url: 'https://www.t-powers.co.jp/talent/hatano/', verified_at: '2026-12-06', source_grade: 'A'}],
      },
    }, null, 2)}\n`);
    const result = importPerformerAnswers({markdown: fixture, root: dir, verifiedAt: '2026-12-07'});
    const record = JSON.parse(readFileSync(path, 'utf8'));
    assert.equal(record.facts.name_romaji[0].value, 'KAEDE FUA');
    assert.equal(record.facts.name_romaji[0].variants[0].value, 'Hatano Yui');
    assert.equal(record.facts.name_romaji[0].variants[0].label, VARIANT_LABEL);
    assert.equal(record.facts.hip_cm[0].value, 103);
    assert.equal(record.facts.hip_cm[0].source_grade, 'A');
    assert.equal(record.facts.hip_cm[0].variants[0].value, 85);
    assert.equal(record.facts.name_tw_market[0].attribution, PUBLIC_WEB_ATTRIBUTION);
    assert.equal(record.facts.name_tw_market[0].source_url, 'https://example.com.tw');
    assert.equal(record.facts.name_official_zh, undefined);
    assert.equal(result.totals.preserved_a > 0, true);
    const again = mergeFacts(record.facts, record.facts);
    assert.equal(again.summary.added.A + again.summary.added.B + again.summary.added.C + again.summary.added.D, 0);
  } finally {
    await removeTempTree(dir);
  }
});

test('downgrades publisher-marked A measurements that are not agency sources', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'cc18-import-answers-downgrade-'));
  try {
    const markdown = `# x

## **題 11｜神宮寺奈緒（21764）**

| 題號 | 答案 | 來源網址 | 一致家數 |
| --- | --- | --- | --- |
| 11-胸圍 | 86 cm | https\\://wpb.shueisha.co.jp/gravure/20260614-131611/?utm_source=chatgpt.com（A） | 1 |
`;
    const result = importPerformerAnswers({markdown, root: dir, verifiedAt: '2026-12-07'});
    const record = JSON.parse(readFileSync(join(dir, 'data/performer-profiles-extra/cc18-tv-actor-21764.json'), 'utf8'));
    assert.equal(record.facts.bust_cm[0].value, 86);
    assert.equal(record.facts.bust_cm[0].source_grade, 'B');
    assert.equal(record.facts.bust_cm[0].attribution, PUBLIC_WEB_ATTRIBUTION);
    assert.equal(record.facts.bust_cm[0].source_url, 'https://wpb.shueisha.co.jp/gravure/20260614-131611/');
    assert.equal(result.totals.added.B, 1);
    assert.equal(result.totals.added.A, 0);
  } finally {
    await removeTempTree(dir);
  }
});

const markdownBatch = `## **題 1｜測試甲（11）**

| 題號 | 答案 | 來源網址 | 一致家數 |
| --- | --- | --- | --- |
| 1-日文藝名 | 測試すみれ（A、C） | [https://agency.example/a](https://agency.example/a?utm_source=chatgpt.com) ; [https://zh.wikipedia.org/wiki/X](https://zh.wikipedia.org/wiki/X?utm_source=chatgpt.com) | 2 |
| 1-台灣市場中文主名 | 倉本堇；又譯：倉本菫（B、C） | [https://jkface.net/e/1](https://jkface.net/e/1?utm_source=chatgpt.com) ; [https://pinkav.tw/a](https://pinkav.tw/a) | 1 |
| 1-羅馬拼音 | Yuna Hinata；姓氏在前為 Hinata Yuna（A） | [https://t-powers.co.jp/p](https://t-powers.co.jp/p) | 1 |
| 1-出道日 | 2024-06-11（商品發售）；2024-06-07（先行配信）（C） | [https://example.com/d](https://example.com/d) | 1 |
| 1-生日 | 11-30，出生年份找不到（A） | [https://t-powers.co.jp/p](https://t-powers.co.jp/p) | 1 |
| 1-專屬片商 | 歷史專屬：MOODYZ；現行契約找不到 | [https://news.example/m](https://news.example/m)（B） | 1 |
| 1-別名 | 本名山田花子 | [https://news.example/m](https://news.example/m)（B） | 1 |
| 1-出道作 | MOODYZ 新人出道作品（D） | [https://example.com/w](https://example.com/w) | 1 |
| 1-身高 | 163 cm | [https://www.t-powers.co.jp/talent/x](https://www.t-powers.co.jp/talent/x)（S） | 1 |
`;

const tabBatch = [
  '題 1｜測試乙（22）',
  '題號\t答案\t來源網址\t一致家數',
  "1-官方 X\t'@naminami_act（公開職業帳號，C級轉載證據）\thttps://www.sotwe.com/info_actent；https://japhub.com/?c=1  Sotwe+1\t2",
  '1-胸圍\t93 cm／G罩杯（A級）\thttps://actenter.com/talent-list/nami-nami/  AV女優プロダクションACT\t1',
  '1-活動狀態\t現役（A級，事務所仍有活動公告）\thttps://www.t-powers.co.jp/talent/小野坂-ゆいか/  t-powers.co.jp\t1',
].join('\n');

test('reads markdown links, multi-grade markers and paren-aware variants', () => {
  const [question] = parseResearchAnswers(markdownBatch);
  const stats = {not_found: 0, no_source: 0, private_blocked: 0, minor_blocked: 0};
  const facts = rowsToIncomingFacts(question, '2026-12-07', stats);
  assert.equal(facts.name_ja[0].source_grade, 'A');
  assert.equal(facts.name_ja[0].source_url, 'https://agency.example/a');
  assert.equal(facts.name_ja[0].agreement_count, 2);
  assert.equal(facts.name_tw_market[0].value, '倉本堇');
  assert.equal(facts.name_tw_market[0].source_grade, 'B');
  assert.equal(facts.name_tw_market[0].variants.length, 1);
  assert.equal(facts.name_tw_market[0].variants[0].value, '倉本菫');
  assert.equal(facts.name_romaji[0].value, 'Yuna Hinata');
  assert.match(facts.name_romaji[0].note, /姓氏在前/);
  assert.equal(facts.debut[0].value, '2024-06-11');
  assert.equal(facts.debut[0].source_grade, 'C');
  assert.equal(facts.debut[0].attribution, PUBLIC_WEB_ATTRIBUTION);
  assert.equal(facts.birth_date[0].value, '11月30日');
  assert.equal(facts.exclusive_studio[0].value, '歷史專屬：MOODYZ');
  assert.equal(facts.aliases, undefined);
  assert.equal(facts.debut_work, undefined);
  assert.equal(facts.height_cm, undefined);
  assert.equal(stats.private_blocked, 1);
});

test('reads tab separated answers with site-name suffixes and note-only parentheses', () => {
  const [question] = parseResearchAnswers(tabBatch);
  assert.equal(question.id, 'cc18-tv-actor-22');
  const facts = rowsToIncomingFacts(question, '2026-12-07');
  assert.equal(facts.official_x[0].value, '@naminami_act');
  assert.equal(facts.official_x[0].source_grade, 'C');
  assert.equal(facts.official_x[0].source_url, 'https://www.sotwe.com/info_actent');
  assert.equal(facts.bust_cm[0].value, 93);
  assert.equal(facts.bust_cm[0].note, 'G罩杯');
  assert.equal(facts.bust_cm[0].source_grade, 'A');
  assert.equal(facts.status[0].value, '現役');
  assert.equal(facts.status[0].source_grade, 'A');
  assert.match(facts.status[0].source_url, /t-powers\.co\.jp/);
});

test('caps a non-official host labelled A and shapes dates', () => {
  const rows = [{number: 1, label: '出道日', answer: '2018-02-08（A）', sources: 'https://zh.wikipedia.org/wiki/X（A）', agreement: '1'}];
  const facts = rowsToIncomingFacts({rows}, '2026-12-07');
  assert.equal(facts.debut[0].source_grade, 'C');
  assert.equal(facts.debut[0].attribution, PUBLIC_WEB_ATTRIBUTION);
  assert.deepEqual(parseDateHead('2008 年 6 月，確切日期未確認'), {value: '2008-06', rest: '確切日期未確認'});
  assert.equal(shapeValue('height_cm', '約 160 cm').value, 160);
  assert.equal(parseAnswerCell('找不到'), null);
  assert.equal(parseAnswerCell('現任專屬找不到'), null);
});
