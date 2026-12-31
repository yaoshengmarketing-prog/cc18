import assert from 'node:assert/strict';
import test from 'node:test';
import {load} from 'cheerio';
import {creditedNameChanges, useApprovedCreditedNames} from '../src/lib/credited-performer-names.mjs';
import {performerForNameCheck, performerPageIssues, workPageIssues} from '../scripts/validate-approved-performer-names.mjs';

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
  assert.deepEqual(creditedNameChanges([relation, {...relation, stable_source_id: 'cc18.tv:actor:42'}]), []);
});
