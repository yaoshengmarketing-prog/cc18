import assert from 'node:assert/strict';
import test from 'node:test';
import {load} from 'cheerio';
import {createMarkdownProcessor} from '@astrojs/markdown-remark';
import {expandWorkTitle} from '../src/lib/work-title-performer-name.mjs';
import {creditedNameChanges, projectWorkDisplayNames, useApprovedCreditedNames} from '../src/lib/credited-performer-names.mjs';
import {performerForNameCheck, performerPageIssues, workPageIssues} from '../scripts/validate-approved-performer-names.mjs';

import localization from '../data/localization/performers-zh-tw.json' with {type: 'json'};
import {buildPerformerLocalizationMap, resolvePerformerDisplayRecord} from '../src/lib/performer-localization-policy.mjs';
import {localizeWorkMarkdown} from '../src/lib/localize-work-markdown.mjs';

const id = 'cc18.tv:actor:26800';
const name = '倉本堇';
const prior = '倉本蓳';
const actressRoute = '/actresses/cc18-tv-actor-26800/';
const workRoute = '/works/mudr-412/';
const relation = {stable_source_id: id, source_name: prior};
const names = creditedNameChanges([relation]);
const profile = (primary) => load(`<title>${primary}作品與人物資料</title>
  <meta property="og:title" content="${primary}作品與人物資料"><h1>${primary}（倉本すみれ）</h1>
  <script type="application/ld+json">{"@type":"Person","name":"${primary}"}</script>`);
const work = (primary) => load(`<title>MUDR-412 ${primary}選片評析</title>
  <meta property="og:title" content="${primary}選片評析"><h1>${primary}｜作品評析</h1>
  <p class="work-cast-line"><a data-performer-id="${id}">${primary}</a>
  <a data-performer-id="${id}"><span lang="ja">倉本すみれ</span></a></p>
  <script type="application/ld+json">{"@type":"Article","about":["MUDR-412","${primary}"]}</script>`);

test('approved names pass on both rendered page types', () => {
  assert.deepEqual(performerPageIssues(profile(name), actressRoute, id, name), []);
  assert.deepEqual(workPageIssues(work(name), workRoute, [{id, name, changes: names}]), []);
});

test('wrong primary names on either page identify the route and stable actor ID', () => {
  assert.equal(performerPageIssues(profile(prior), actressRoute, id, name).length, 4);
  const issues = workPageIssues(work(prior), workRoute, [{id, name, changes: names}]);
  assert.equal(issues.length, 5);
  assert.ok(issues.every(({message}) => message.includes(workRoute) && message.includes(id)));
});

test('protected exceptions match only the existing route, actor, field and value', () => {
  const protectedRoute = '/works/waaa-712/';
  const check = (route, value, exceptions) => performerForNameCheck(route, id, 'H1', value, name, false, exceptions);
  const baseline = check(protectedRoute, prior);
  const exceptions = {[baseline.key]: baseline.fingerprint, [`${workRoute} ${id} H1`]: baseline.fingerprint};
  assert.equal(check(protectedRoute, prior, exceptions), null);
  assert.ok(check(protectedRoute, prior + '新標題', exceptions));
  assert.ok(check(workRoute, prior, exceptions));
});

test('generation uses the credited ID without changing an ambiguous or annotated name', () => {
  assert.equal(useApprovedCreditedNames(`${prior}｜作品評析`, names), `${name}｜作品評析`);
  assert.equal(useApprovedCreditedNames(`來源署名：${prior}`, names), `來源署名：${prior}`);
  const ambiguous = creditedNameChanges([relation, {...relation, stable_source_id: 'cc18.tv:actor:42'}]);
  assert.equal(useApprovedCreditedNames(prior, ambiguous), prior);
});

test('a legacy-spelling work uses the approved name in public fields and Markdown without changing the source', async () => {
  const id = 'NAME-661';
  const official = '倉本すみれ';
  const raw = {
    id, title: id + ' ' + prior + '評析', seoTitle: id + ' ' + prior + '影評',
    socialTitle: prior + '作品', translatedTitleZhTw: prior + '作品',
    sourceTitle: prior + '原始標題', sourceUrl: 'https://example.com/' + prior, originalTitleJa: official,
  };
  const projected = projectWorkDisplayNames(raw, [relation]);
  for (const field of ['title', 'seoTitle', 'socialTitle', 'translatedTitleZhTw']) {
    assert.equal(projected[field], raw[field].replace(prior, name), field);
  }
  for (const field of ['sourceTitle', 'sourceUrl', 'originalTitleJa']) assert.equal(projected[field], raw[field]);
  const annotated = '官方日文署名為' + official + '。又譯：' + prior;
  const related = {type: 'link', url: '/works/waaa-706/', children: [{type: 'text', value: prior}]};
  const source = {type: 'link', url: raw.sourceUrl, children: [{type: 'text', value: annotated}]};
  const text = {type: 'text', value: '由' + prior + '演出。'};
  const body = {type: 'root', children: [{type: 'paragraph', children: [text, source, related]}]};
  const countHan = (value) => [...value.matchAll(/\p{Script=Han}/gu)].length;
  const before = countHan(text.value + source.children[0].value + related.children[0].value);
  localizeWorkMarkdown(body, id, () => [relation]);
  assert.equal(text.value, '由' + name + '演出。');
  assert.equal(source.children[0].value, annotated);
  assert.equal(source.url, raw.sourceUrl);
  assert.equal(related.children[0].value, name);
  assert.equal(related.url, '/works/waaa-706/');
  assert.equal(countHan(text.value + source.children[0].value + related.children[0].value), before);
  assert.deepEqual(workPageIssues(work(name), workRoute, [{id: relation.stable_source_id, name, changes: names}]), []);
  const processor = await createMarkdownProcessor({remarkPlugins: [() => (tree) => localizeWorkMarkdown(tree, id, () => [relation])]});
  const rendered = await processor.render('由' + prior + '演出。\n\n' + annotated + '\n\n[' + prior + '](/works/waaa-706/)');
  const $ = load(rendered.code);
  assert.equal($('p').first().text(), '由' + name + '演出。');
  assert.equal($('p').eq(1).text(), annotated);
  assert.equal($('a').text(), name);
  assert.equal($('a').attr('href'), '/works/waaa-706/');
  const heading = expandWorkTitle(projected.seoTitle, {name, formatted: name + '（' + official + '）', approved: true}, {maxLength: 70});
  assert.ok(heading.includes(name + '（' + official + '）'));
});

test('scheduled draft copy keeps its bound ID and can ingest an attested spelling', () => {
  const known = buildPerformerLocalizationMap(localization);
  for (const observed of [prior, name, '倉本菫']) {
    const relationForWork = {...relation, source_name: observed};
    const raw = {id: 'NAME-662', seoTitle: 'NAME-662 ' + observed + '影評', sourceTitle: observed};
    const projected = projectWorkDisplayNames(raw, [relationForWork]);
    assert.equal(projected.seoTitle, 'NAME-662 ' + name + '影評');
    assert.equal(projected.sourceTitle, observed);
    assert.equal(resolvePerformerDisplayRecord({stablePerformerId: id, sourceName: observed, localizations: known}).source_actor_id, id);
  }
  assert.throws(() => resolvePerformerDisplayRecord({
    stablePerformerId: id, sourceName: '別人的名字', localizations: known,
  }), /differs from the source relation/u);
});
