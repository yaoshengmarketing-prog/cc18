import assert from 'node:assert/strict';
import test from 'node:test';
import {
  attachWorkCatalogLinks, attachWorkPerformerLinks, buildWorkPublicProfile, chooseWorkPrimary, findPerformerPage, findWorkPage,
  formatEditions, formatWorkTypes, hiddenReasonForWork,
  OFFICIAL_SOURCE_LABEL, PUBLIC_WEB_SOURCE_LABEL,
} from '../src/lib/work-public-profile.mjs';
import {STUDENT_AGE_REVIEW_WORKS} from '../scripts/data/import-work-answers.mjs';
import {controlWorkIds} from '../src/lib/control-group.mjs';

const entry = (value, grade, extra = {}) => ({
  value, source_url: extra.source_url ?? `https://example.com/${grade}`, verified_at: '2026-12-07', source_grade: grade,
  ...(grade === 'C' || grade === 'D' ? {attribution: '網路公開資料整理'} : {}), ...extra,
});

test('as_primary:false attribution is never the main value and only appears under 又譯／另有說法', () => {
  const weak = chooseWorkPrimary([entry('花子', 'C', {as_primary: false})]);
  assert.equal(weak.primary, null);
  assert.deepEqual(weak.variants.map((item) => item.value), ['花子']);
  const profile = buildWorkPublicProfile({id: 'ZZ-101', facts: {
    performers_ja: [entry('花子', 'C', {as_primary: false}), entry('華子', 'A')],
    label: [entry('ExampleLabel', 'A')],
  }});
  const row = profile.rows.find((item) => item.key === 'performers_ja');
  assert.equal(row.items[0].text, '華子');
  assert.equal(row.items[0].source.label, OFFICIAL_SOURCE_LABEL);
  assert.deepEqual(row.variants.map((item) => item.text), ['花子']);
  assert.equal(row.variants[0].source.label, PUBLIC_WEB_SOURCE_LABEL);
});

test('rows cover attribution, editions, compilations, codes, label, types and tags; missing fields and 未知 are omitted', () => {
  assert.equal(formatWorkTypes(['compilation', 'vr']), '精選集／總集篇、VR');
  assert.equal(formatEditions([{edition: 'streaming', date: '2024-03-05', minutes: 120}, {edition: 'dvd', date: '2024-04-01', minutes: 150}]), '配信 2024年3月5日 120 分鐘；DVD 2024年4月1日 150 分鐘');
  const profile = buildWorkPublicProfile({id: 'ZZ-201', facts: {
    credit_status: [entry('uncredited', 'A')],
    editions: [entry([{edition: 'dvd', date: '2024-04-01', minutes: 119}], 'A')],
    included_in: [entry(['PBD-530', 'S1-999'], 'A')],
    dvd_code: [entry('FNS-271', 'A')],
    fanza_code: [entry('1fns00271', 'A', {source_url: 'https://api.video.dmm.co.jp/graphql', source_product_url: 'https://video.dmm.co.jp/av/content/?id=1fns00271'})],
    label: [entry('FALENO', 'A')],
    work_types: [entry(['standalone'], 'A')],
    tags: [entry(['美乳', '手コキ'], 'C')],
  }});
  const textOf = (key) => profile.rows.find((row) => row.key === key);
  assert.equal(textOf('credit_status').items[0].text, '官方未列演員');
  assert.match(textOf('editions').items[0].text, /DVD 2024年4月1日 119 分鐘/);
  assert.equal(textOf('included_in').items[0].text, 'PBD-530、S1-999');
  assert.equal(textOf('dvd_code').items[0].text, 'FNS-271');
  assert.equal(textOf('fanza_code').items[0].text, '1fns00271');
  assert.equal(textOf('fanza_code').items[0].source.url, 'https://video.dmm.co.jp/av/content/?id=1fns00271');
  assert.equal(textOf('label').items[0].text, 'FALENO');
  assert.equal(textOf('work_types').items[0].text, '單體作品');
  assert.equal(textOf('tags').items[0].text, '美乳、手コキ');
  assert.equal(textOf('tags').items[0].source.label, PUBLIC_WEB_SOURCE_LABEL);
  assert.ok(!profile.rows.some((row) => row.key === 'maker'));
  assert.ok(!profile.rows.some((row) => /未知/.test(`${row.items.map((item) => item.text).join('')} ${row.label}`)));
});

test('student-age review works, protected works and the control group get no block', () => {
  const pending = [...STUDENT_AGE_REVIEW_WORKS][0];
  assert.equal(hiddenReasonForWork(pending), 'pending_review');
  assert.equal(buildWorkPublicProfile({id: pending, facts: {label: [entry('X', 'A')]}}).rows.length, 0);
  assert.equal(hiddenReasonForWork('WAAA-699'), 'protected');
  assert.equal(buildWorkPublicProfile({id: 'WAAA-699', facts: {label: [entry('X', 'A')]}}).rows.length, 0);
  assert.equal(hiddenReasonForWork('CEAD-763'), 'protected');
  const controlId = [...controlWorkIds][0];
  assert.equal(hiddenReasonForWork(controlId), 'control');
  assert.equal(buildWorkPublicProfile({id: controlId, facts: {label: [entry('X', 'A')]}}).rows.length, 0);
});

test('attribution names link to an on-site actress page when the catalog has exactly one match', () => {
  const profile = buildWorkPublicProfile({id: 'ZZ-301', facts: {
    performers_ja: [entry('美園和花、花子', 'C', {agreement_count: 2})],
    performers_zh: [entry('美園和花', 'C', {agreement_count: 2})],
  }});
  const ja = profile.rows.find((row) => row.key === 'performers_ja');
  assert.equal(ja.label, '女優歸屬');
  assert.equal(ja.items[0].source.label, '網路公開資料整理・2 家');
  const catalog = [
    {primary_display_name: '美園和花', name_ja: '美園和花', href: '/performers/cc18-tv-actor-1/', stable_performer_id: 'cc18.tv:actor:1'},
    {primary_display_name: '另一人', name_ja: '別の人', href: '/performers/cc18-tv-actor-2/', stable_performer_id: 'cc18.tv:actor:2'},
  ];
  const linked = attachWorkPerformerLinks(profile, catalog);
  const parts = linked.rows.find((row) => row.key === 'performers_ja').items[0].parts;
  assert.equal(parts[0].href, '/performers/cc18-tv-actor-1/');
  assert.equal(parts[1].href, '');
  assert.equal(findPerformerPage('花子', catalog), null);
  const ambiguous = attachWorkPerformerLinks(profile, [
    ...catalog,
    {primary_display_name: '美園和花', name_ja: '美園和花', href: '/performers/cc18-tv-actor-9/', stable_performer_id: 'cc18.tv:actor:9'},
  ]);
  assert.equal(ambiguous.rows.find((row) => row.key === 'performers_ja').items[0].parts[0].href, '');
});

test('included compilations link to an on-site work page when exactly one published page matches', () => {
  const profile = buildWorkPublicProfile({id: 'ZZ-401', facts: {
    included_in: [entry(['PBD-530', 'S1-999'], 'A')],
    editions: [entry([{edition: 'dvd', date: '2024-04-01', minutes: 119}], 'A')],
  }});
  assert.match(profile.rows.find((row) => row.key === 'editions').items[0].text, /DVD 2024年4月1日 119 分鐘/);
  const works = [
    {id: 'PBD-530', href: '/works/pbd-530/'},
    {id: 'FNS-271', href: '/works/fns-271/'},
  ];
  const linked = attachWorkCatalogLinks(profile, works);
  const parts = linked.rows.find((row) => row.key === 'included_in').items[0].parts;
  assert.equal(parts[0].href, '/works/pbd-530/');
  assert.equal(parts[0].stable_work_id, 'PBD-530');
  assert.equal(parts[1].href, '');
  assert.equal(findWorkPage('PBD-530', works).href, '/works/pbd-530/');
  const ambiguous = attachWorkCatalogLinks(profile, [
    ...works,
    {id: 'PBD-530', href: '/works/pbd-530-alt/'},
  ]);
  assert.equal(ambiguous.rows.find((row) => row.key === 'included_in').items[0].parts[0].href, '');
});
