import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, existsSync, readFileSync, mkdirSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {parseResearchAnswers} from '../scripts/data/import-research-answers.mjs';
import {
  STUDENT_AGE_REVIEW_WORKS, WORK_FIELD_LABELS, applyAttributionRule, canBeAttributionPrimary,
  cleanAttributionName, extractPerformerName, hyphenateCatalogCode, importWorkAnswers,
  isExcludedByCollectionRule, isFieldOmittedByInstruction, parseCreditAnswer, parseEditions,
  parseIncludedIn, parseMinutes, parseWorkTypes, shapeWorkValue, workFieldFromLabel, workPath,
} from '../scripts/data/import-work-answers.mjs';

const date = '2026-12-07';
const tmp = () => mkdtempSync(join(tmpdir(), 'work-answers-'));
const run = (markdown, root = tmp(), dryRun = false) => importWorkAnswers({markdown, root, verifiedAt: date, dryRun});
const load = (root, id) => JSON.parse(readFileSync(workPath(root, id), 'utf8'));

const pipe = (id, rows, title = id) => [
  `## **題 1｜${title}**`,
  '| 題號 | 答案 | 來源網址 | 一致家數 |',
  '| --- | --- | --- | --- |',
  ...rows.map((row) => `| 1-${row[0]} | ${row[1]} | ${row[2]} | ${row[3] ?? '1'} |`),
  '',
].join('\n');

test('work and performer headers parse side by side, and every work question label maps to a field', () => {
  const questions = parseResearchAnswers([
    '## **題 1｜測試女優（189）**',
    '| 1-出道日 | 2008-06-03 | https://example.com/a（A） | 1 |',
    '## **題 1｜STCV-610**',
    '| 1-是否有獨立官方署名證據 | 找不到 | 無 | 無 |',
    '題 2｜FNS-271（FNS-271）',
    '| 2-官方簡介 | 簡介 | https://faleno.jp/top/works/fns271/（A） | 1 |',
  ].join('\n'));
  assert.equal(questions[0].kind, 'performer');
  assert.equal(questions[0].id, 'cc18-tv-actor-189');
  assert.equal(questions[1].kind, 'work');
  assert.equal(questions[1].id, 'STCV-610');
  assert.equal(questions[2].kind, 'work');
  assert.equal(questions[2].id, 'FNS-271');
  const expected = [
    '是否有獨立官方署名證據', '官方簡介', '封面來源', 'DVD 片長', '收錄於精選集', 'DVD 品番',
    'FANZA 品番', 'FANZA 商品頁與核對日', '作品類型', '官方標籤', '廠牌', '片商作品頁與核對日',
    '版本日期／片長', '配信片長', '配信開始日', '官方發售日', '演員日文官方署名', '掛名狀態',
  ];
  for (const label of expected) assert.ok(WORK_FIELD_LABELS[label], `missing mapping for ${label}`);
});

test('uncredited attribution from one public site is a primary value, labelled 網路公開資料整理, and official credit still wins', () => {
  assert.equal(extractPerformerName('有，經紀公司作品名單明示同一人為花子'), '花子');
  assert.equal(parseCreditAnswer('找不到').kind, 'not_found');
  assert.equal(parseCreditAnswer('無獨立官方署名證據').kind, 'uncredited');
  const weak = applyAttributionRule({value: '花子', source_grade: 'C', agreement_count: 1, source_url: 'https://example.com/c', verified_at: date, attribution: '網路公開資料整理'});
  assert.equal(weak.as_primary, undefined);
  assert.equal(canBeAttributionPrimary({value: '花子', source_url: 'https://example.com/c', source_grade: 'C', agreement_count: 1}), true);
  assert.equal(canBeAttributionPrimary({value: '花子', source_url: 'https://t-powers.co.jp/x', source_grade: 'A', agreement_count: 1}), true);

  const root = tmp();
  const agency = 'https://t-powers.co.jp/talent/sample/works';
  const wiki = 'https://ja.wikipedia.org/wiki/Hanako';
  run(pipe('ZZ-101', [['是否有獨立官方署名證據', '有，經紀公司作品名單明示同一人為花子', `${wiki}（C）`, '1']]), root);
  const first = load(root, 'ZZ-101');
  assert.equal(first.facts.performers_ja[0].value, '花子');
  assert.equal(first.facts.performers_ja[0].as_primary, undefined);
  assert.equal(first.facts.performers_ja[0].source_grade, 'C');
  assert.equal(first.facts.performers_ja[0].attribution, '網路公開資料整理');
  assert.equal(first.facts.performers_ja[0].agreement_count, 1);
  assert.ok(!first.facts.credit_status);

  run(pipe('ZZ-101', [['是否有獨立官方署名證據', '有，事務所名單明示同一人為花子', `${agency}（A）`, '1']]), root);
  const promoted = load(root, 'ZZ-101');
  assert.equal(promoted.facts.performers_ja[0].value, '花子');
  assert.equal(promoted.facts.performers_ja[0].source_grade, 'A');
  assert.equal(promoted.facts.performers_ja[0].as_primary, undefined);
  assert.equal(promoted.facts.credit_status[0].value, 'credited');

  run(pipe('ZZ-102', [['是否有獨立官方署名證據', '花子（又譯／另有說法：華子）', 'https://example.com/one（C）；https://example.com/two（C）', '2']]), root);
  const agreed = load(root, 'ZZ-102');
  assert.equal(agreed.facts.performers_ja[0].as_primary, undefined);
  assert.ok((agreed.facts.performers_ja[0].agreement_count ?? 0) >= 2);
  assert.equal(agreed.facts.performers_ja[0].variants[0].value, '華子');
  assert.equal(agreed.facts.performers_ja[0].variants[0].label, '又譯／另有說法');
});

test('version and compilation answers take the edition, runtime, page and collection fields', () => {
  assert.equal(parseMinutes('2時間3分'), 123);
  assert.equal(parseMinutes('119分鐘'), 119);
  assert.deepEqual(parseEditions('配信 2024年3月5日／120分；DVD 2024-04-01／150分；藍光 2024-05-02／150分'), [
    {edition: 'streaming', date: '2024-03-05', minutes: 120},
    {edition: 'dvd', date: '2024-04-01', minutes: 150},
    {edition: 'blu_ray', date: '2024-05-02', minutes: 150},
  ]);
  assert.deepEqual(parseIncludedIn('收錄於 PBD-530、S1-999'), ['PBD-530', 'S1-999']);
  assert.deepEqual(parseWorkTypes('精選集、VR'), ['compilation', 'vr']);
  assert.deepEqual(parseWorkTypes('單體作品'), ['standalone']);
  assert.deepEqual(shapeWorkValue('dvd_runtime', '119分鐘').value, 119);

  const root = tmp();
  const studio = 'https://faleno.jp/top/works/fns271/';
  const fanza = 'https://video.dmm.co.jp/av/content/?id=1fns00271';
  const markdown = pipe('FNS-271', [
    ['官方簡介', '官方商品簡介一段', `${studio}（A）`, '1'],
    ['封面來源', studio, `${studio}（A）`, '1'],
    ['DVD 片長', '119分鐘', 'https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=1fns271/（A）', '1'],
    ['配信片長', '120分', `${fanza}（A）`, '1'],
    ['配信開始日', '2024年3月5日', `${fanza}（A）`, '1'],
    ['版本日期／片長', '配信 2024年3月5日／120分；DVD 2024-04-01／150分', `${fanza}（A）`, '1'],
    ['收錄於精選集', 'PBD-530', `${studio}（A）`, '1'],
    ['DVD 品番', 'FNS-271', 'https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=1fns271/（A）', '1'],
    ['FANZA 品番', '1fns00271', `${fanza}（A）`, '1'],
    ['FANZA 商品頁與核對日', `${fanza}（2026-12-07）`, `${fanza}（A）`, '1'],
    ['片商作品頁與核對日', studio, `${studio}（A）`, '1'],
    ['廠牌', 'FALENO', `${fanza}（A）`, '1'],
    ['作品類型', '單體作品', `${studio}（A）`, '1'],
    ['官方標籤', '美乳、手コキ', `${fanza}（A）`, '1'],
  ]);
  const result = run(markdown, root);
  assert.equal(result.totals.written, 1);
  const facts = load(root, 'FNS-271').facts;
  assert.equal(facts.synopsis[0].value, '官方商品簡介一段');
  assert.equal(facts.dvd_runtime[0].value, 119);
  assert.equal(facts.streaming_runtime[0].value, 120);
  assert.equal(facts.distribution_start[0].value, '2024-03-05');
  assert.equal(facts.editions[0].value[0].edition, 'streaming');
  assert.equal(facts.included_in[0].value, 'PBD-530');
  assert.equal(facts.dvd_code[0].value, 'FNS-271');
  assert.equal(facts.fanza_code[0].value, '1fns00271');
  assert.equal(facts.fanza_page[0].value, fanza);
  assert.equal(facts.official_page[0].value, studio);
  assert.equal(facts.label[0].value, 'FALENO');
  assert.deepEqual(facts.work_types[0].value, ['standalone']);
  assert.deepEqual(facts.tags[0].value, ['美乳', '手コキ']);
  assert.equal(facts.cover[0].source_grade, 'A');
});

test('markdown-link, in-answer grades and tab answers all import work fields', () => {
  const root = tmp();
  const md = [
    '## **題 1｜ZZ-201**',
    '| 題號 | 答案 | 來源網址 | 一致家數 |',
    '| 1-廠牌 | ExampleLabel | [https://video.dmm.co.jp/av/content/?id=zz00201](https://video.dmm.co.jp/av/content/?id=zz00201)（A） | 1 |',
    '',
  ].join('\n');
  const parens = [
    '## **題 1｜ZZ-202**',
    '| 1-配信片長 | 100分（A） | https://video.dmm.co.jp/av/content/?id=zz00202 | 1 |',
    '',
  ].join('\n');
  const tab = [
    '題 1｜ZZ-203',
    ['1-DVD 品番', 'ZZ-203', 'https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=zz203/（A）', '1'].join('\t'),
  ].join('\n');
  assert.equal(run(md, root).totals.added.A, 1);
  assert.equal(load(root, 'ZZ-201').facts.label[0].value, 'ExampleLabel');
  assert.equal(run(parens, root).totals.added.A, 1);
  assert.equal(load(root, 'ZZ-202').facts.streaming_runtime[0].value, 100);
  assert.equal(run(tab, root).totals.added.A, 1);
  assert.equal(load(root, 'ZZ-203').facts.dvd_code[0].value, 'ZZ-203');
});

test('student or age works stay pending, private and minor text are blocked, protected works are skipped, and 找不到 is not written', () => {
  const root = tmp();
  const pendingId = [...STUDENT_AGE_REVIEW_WORKS][0];
  const pending = run(pipe(pendingId, [['官方簡介', '一段簡介', 'https://faleno.jp/top/works/x/（A）', '1']]), root);
  assert.equal(pending.totals.pending_review, 1);
  assert.equal(pending.totals.written, 0);
  assert.equal(existsSync(workPath(root, pendingId)), false);

  const minor = run(pipe('ZZ-301', [['官方簡介', '高校生設定的簡介', 'https://faleno.jp/top/works/x/（A）', '1']]), root);
  assert.equal(minor.totals.pending_review, 1);
  assert.equal(existsSync(workPath(root, 'ZZ-301')), false);

  const priv = run(pipe('ZZ-302', [['官方簡介', '提到住址與感情的文字', 'https://faleno.jp/top/works/x/（A）', '1']]), root);
  assert.equal(priv.totals.private_blocked, 1);
  assert.equal(existsSync(workPath(root, 'ZZ-302')), false);

  const protectedId = 'WAAA-699';
  const blocked = run(pipe(protectedId, [['廠牌', 'MOODYZ', 'https://www.moodyz.com/works/x/（A）', '1']]), root);
  assert.equal(blocked.totals.protected_skipped, 1);
  assert.equal(existsSync(workPath(root, protectedId)), false);

  const missing = run(pipe('ZZ-303', [['官方簡介', '找不到', '無', '無']]), root);
  assert.equal(missing.totals.not_found, 1);
  assert.equal(missing.totals.written, 0);
});

test('an existing official A value is kept, the other writing goes to 又譯／另有說法, and a second run writes nothing', () => {
  const root = tmp();
  mkdirSync(join(root, 'data/official-facts-extra'), {recursive: true});
  writeFileSync(workPath(root, 'ZZ-401'), `${JSON.stringify({
    schema_version: 1, id: 'ZZ-401',
    facts: {label: [{value: 'OFFICIAL', source_url: 'https://faleno.jp/top/works/x/', verified_at: date, source_grade: 'A'}]},
  }, null, 2)}\n`);
  const markdown = pipe('ZZ-401', [['廠牌', 'WebsiteLabel', 'https://ja.wikipedia.org/wiki/X（C）', '1']]);
  const first = run(markdown, root);
  assert.equal(first.totals.preserved_a, 1);
  const facts = load(root, 'ZZ-401').facts;
  assert.equal(facts.label[0].value, 'OFFICIAL');
  assert.equal(facts.label[0].variants[0].value, 'WebsiteLabel');
  assert.equal(facts.label[0].variants[0].label, '又譯／另有說法');
  assert.equal(run(markdown, root).totals.written, 0);
});

test('the wide attribution table and 另有說法 column import one-source names as the main value', () => {
  const root = tmp();
  const markdown = [
    '題號｜番號｜女優日文名｜女優中文名｜來源網址｜一致家數｜另有說法',
    '1｜ZZ-501｜花子｜小花｜https://example.com/db（C）｜1｜華子',
    '',
  ].join('\n');
  assert.equal(run(markdown, root).totals.written, 1);
  const facts = load(root, 'ZZ-501').facts;
  assert.equal(facts.performers_ja[0].value, '花子');
  assert.equal(facts.performers_ja[0].as_primary, undefined);
  assert.equal(facts.performers_ja[0].attribution, '網路公開資料整理');
  assert.equal(facts.performers_ja[0].agreement_count, 1);
  assert.equal(facts.performers_ja[0].variants[0].value, '華子');
  assert.equal(facts.performers_ja[0].variants[0].label, '又譯／另有說法');
  assert.equal(facts.performers_zh[0].value, '小花');
  assert.ok(!facts.credit_status);
});

test('rule-excluded answers are not imported, site-name suffixes are cleaned, and agreement_count follows 一致家數', () => {
  assert.equal(isExcludedByCollectionRule('不列入／涉及匿名人物辨識及隱私疑慮'), true);
  assert.equal(isExcludedByCollectionRule('不收錄／依指定排除規則處理'), true);
  assert.equal(cleanAttributionName('唯奈美月  日本女优资料库'), '唯奈美月');
  assert.equal(cleanAttributionName('結城るみな  The Idol Base 日本女优数据库'), '結城るみな');
  assert.equal(cleanAttributionName('找不到獨立中文用例'), '');
  assert.equal(cleanAttributionName('保留日文藝名'), '');
  assert.equal(cleanAttributionName('AVBase 另列星空のあ（1 家）'), '星空のあ');
  const root = tmp();
  const markdown = [
    '題號｜番號｜女優日文名｜女優中文名｜來源網址｜一致家數｜另有說法',
    '1｜ZZ-601｜花子｜小花  日本女优资料库｜https://example.com/a?utm_source=chatgpt.com https://example.com/b｜1｜存在其他辨識結果，未採用',
    '2｜ZZ-602｜不列入｜｜https://example.com/x｜1｜依指定題材排除規則處理',
    '3｜ZZ-603｜找不到｜找不到｜無｜無｜排除人臉比對來源',
    '4｜ZZ-604｜華子｜保留日文藝名｜https://example.com/c（C）｜2｜',
    '',
  ].join('\n');
  const result = run(markdown, root);
  assert.equal(result.totals.written, 2);
  assert.equal(result.totals.rule_excluded, 2);
  assert.ok(!existsSync(workPath(root, 'ZZ-602')));
  assert.ok(!existsSync(workPath(root, 'ZZ-603')));
  const one = load(root, 'ZZ-601').facts;
  assert.equal(one.performers_ja[0].value, '花子');
  assert.equal(one.performers_ja[0].agreement_count, 1);
  assert.equal(one.performers_ja[0].attribution, '網路公開資料整理');
  assert.ok(!one.performers_ja[0].variants);
  assert.match(one.performers_ja[0].note, /存在其他辨識結果/);
  assert.equal(one.performers_zh[0].value, '小花');
  assert.equal(one.performers_ja[0].source_url, 'https://example.com/a');
  const two = load(root, 'ZZ-604').facts;
  assert.equal(two.performers_ja[0].value, '華子');
  assert.equal(two.performers_ja[0].agreement_count, 2);
  assert.ok(!two.performers_zh);
});

test('semicolon-separated attribution keeps the first name as the main value and the rest as 另有說法', () => {
  const root = tmp();
  const markdown = [
    '題號｜番號｜女優日文名｜女優中文名｜來源網址｜一致家數｜另有說法',
    '1｜ZZ-701｜藤川れいな；Haru Ogawa（日文寫法未取得）｜藤川怜奈；找不到｜https://example.com/goji（C）｜1｜',
    '',
  ].join('\n');
  assert.equal(run(markdown, root).totals.written, 1);
  const facts = load(root, 'ZZ-701').facts;
  assert.equal(facts.performers_ja[0].value, '藤川れいな');
  assert.equal(facts.performers_ja[0].variants[0].value, 'Haru Ogawa');
  assert.equal(facts.performers_zh[0].value, '藤川怜奈');
});


test('official studio pages are grade A even if the answer labelled them B, and DVD codes get a hyphen', () => {
  assert.equal(hyphenateCatalogCode('DASS231'), 'DASS-231');
  assert.equal(hyphenateCatalogCode('CAWB078'), 'CAWB-078');
  const root = tmp();
  const markdown = pipe('ADN-814', [
    ['官方發售日', '2026-11-05', 'https://attackers.net/works/detail/ADN814（B）', '1'],
    ['DVD 品番', 'ADN814', 'https://attackers.net/works/detail/ADN814（B）', '1'],
    ['封面來源', '官方作品頁圖片', 'https://attackers.net/works/detail/ADN814（B）', '1'],
  ]);
  assert.equal(run(markdown, root).totals.written, 1);
  const facts = load(root, 'ADN-814').facts;
  assert.equal(facts.official_release[0].source_grade, 'A');
  assert.equal(facts.official_release[0].attribution, undefined);
  assert.equal(facts.dvd_code[0].value, 'ADN-814');
  assert.equal(facts.cover[0].value, 'https://attackers.net/works/detail/ADN814');
  assert.equal(facts.cover[0].source_grade, 'A');
});

test('versions without a medium are not imported, date-only DVD editions are, and field-level exclusion phrases skip only that field', () => {
  assert.deepEqual(parseEditions('2026-10-15；片長記載為120，版本未明'), []);
  assert.deepEqual(parseEditions('DVD 2026-11-05'), [{edition: 'dvd', date: '2026-11-05'}]);
  assert.equal(isFieldOmittedByInstruction('依指定排除條件不列'), true);
  assert.equal(isFieldOmittedByInstruction('未收錄，依題單內容限制排除'), true);
  assert.equal(isExcludedByCollectionRule('依指定排除條件不列'), false);
  const root = tmp();
  const markdown = [
    '題 1｜BBAN-612',
    ['1-版本日期／片長', 'DVD 2026-10-01／119分', 'https://bibian-av.com/works/detail/BBAN612（A）', '1'].join('\t'),
    ['1-作品類型', '依指定排除條件不列', '無', '無'].join('\t'),
    '',
    '題 2｜MUDR-406',
    ['2-官方簡介', '未收錄，依題單內容限制排除', 'https://example.com/x（C）', '1'].join('\t'),
    ['2-廠牌', 'Muku', 'https://example.com/x（C）', '1'].join('\t'),
    '',
  ].join('\n');
  const result = run(markdown, root);
  assert.equal(result.totals.written, 2);
  assert.equal(result.totals.rule_excluded, 2);
  const one = load(root, 'BBAN-612').facts;
  assert.equal(one.editions[0].value[0].edition, 'dvd');
  assert.ok(!one.work_types);
  const two = load(root, 'MUDR-406').facts;
  assert.ok(!two.synopsis);
  assert.equal(two.label[0].value, 'Muku');
  assert.equal(two.label[0].attribution, '網路公開資料整理');
});

test('grouped 第 N 題：CODE headers attach following rows to that work', () => {
  const root = tmp();
  const markdown = [
    '第 6 題：CMN-265',
    ['6-官方發售日', '2026-09-01', 'https://attackers.net/works/detail/CMN265（A）', '1'].join('\t'),
    '',
  ].join('\n');
  assert.equal(run(markdown, root).totals.written, 1);
  assert.equal(load(root, 'CMN-265').facts.official_release[0].value, '2026-09-01');
});

test('labels without spaces still map, and official plot synopses with 結婚 are imported', () => {
  assert.equal(workFieldFromLabel('DVD品番'), 'dvd_code');
  assert.equal(workFieldFromLabel('FANZA商品頁與核對日'), 'fanza_page');
  const root = tmp();
  const markdown = pipe('ACHJ-089', [
    ['官方簡介', '以已婚女性與鄰居之間的互動為主軸。', 'https://madonna-av.com/works/detail/ACHJ089（A）', '1'],
    ['DVD品番', 'ACHJ089', 'https://madonna-av.com/works/detail/ACHJ089（A）', '1'],
  ]);
  assert.equal(run(markdown, root).totals.written, 1);
  const facts = load(root, 'ACHJ-089').facts;
  assert.match(facts.synopsis[0].value, /已婚女性/);
  assert.equal(facts.dvd_code[0].value, 'ACHJ-089');
});
