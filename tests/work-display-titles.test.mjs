import test from 'node:test';
import assert from 'node:assert/strict';
import {controlWorkIds} from '../src/lib/control-group.mjs';
import {cleanWorkSourceTitle, workDisplayTitles} from '../src/lib/work-display-titles.mjs';
import {validateWorkSeoNames} from '../scripts/postbuild-seo.mjs';

test('work display titles retain stored spelling and only remove whitespace and a duplicate code prefix', () => {
  assert.equal(cleanWorkSourceTitle('ABC-123', '  abc-123　片名  そのまま  '), '片名  そのまま');
  assert.equal(cleanWorkSourceTitle('ABC-123', 'ABC-1234 片名'), 'ABC-1234 片名');
  assert.equal(cleanWorkSourceTitle('ABC-123', 'ABC-123：片名'), 'ABC-123：片名');
  const input = {id: 'ABC-123', sourceTitle: ' ABC-123 片名 ', titleJa: '原題'};
  assert.deepEqual(workDisplayTitles(input).alternateNames, ['原題', '片名']);
  assert.deepEqual(workDisplayTitles({...input, titleJa: '片名'}).alternateNames, ['片名']);
  assert.deepEqual(workDisplayTitles({id: 'ABC-123'}).alternateNames, []);
  for (const field of ['heading', 'title', 'seoTitle']) {
    const result = workDisplayTitles({...input, [field]: '片名'});
    assert.equal(result.reason, 'duplicate');
    assert.deepEqual(result.alternateNames, ['原題']);
  }
});

test('work display titles suppress student markers and titles without Han characters', () => {
  for (const term of ['國中', '小學', '中學', '高中', 'JK', 'ＪＫ', 'J●', '女子校生', '女學生', '制服少女', '未成年']) {
    const result = workDisplayTitles({id: 'ABC-123', sourceTitle: `ABC-123 ${term}的故事`});
    assert.equal(result.reason, 'student', term);
    assert.equal(result.zhTitle, '');
  }
  assert.equal(workDisplayTitles({id: 'ABC-123', sourceTitle: 'ABC-123 そのまま'}).reason, 'no-han');
  assert.equal(workDisplayTitles({id: 'ABC-123', sourceTitle: 'JKT片名'}).zhTitle, 'JKT片名');
});

const retainedIds = ['WAAA-699', 'CEAD-763', 'ORECS-725', 'TKG-003', 'TKG-004'];
const performer = {
  stable_performer_id: 'cc18.tv:actor:1', primary_display_name: '主名',
  href: '/actresses/cc18-tv-actor-1/', public_alias_names: ['曾用名', '常見寫法'],
};
const actorLine = '<details class="work-details" open><section class="fact-sheet">'
  + '<a data-performer-id="cc18.tv:actor:1">主名</a>'
  + '<span class="work-performer-aliases" data-alias-performer-id="cc18.tv:actor:1">（又譯：曾用名、常見寫法）</span>'
  + '</section></details>';
const zhLine = '<p class="work-name-line zh-source-title" lang="zh-Hant"><span>中文片名：</span><b>片名</b></p>';
const actor = {'@type': 'Person', name: '主名', url: 'https://jav.com.tw/actresses/cc18-tv-actor-1/', alternateName: performer.public_alias_names};
const html = (fields = {}, lines = '') => '<h1>文章標題</h1>' + lines
  + '<script type="application/ld+json">' + JSON.stringify({'@type': 'Article', ...fields}) + '</script>';
const verify = (id, page, performers = [performer]) => validateWorkSeoNames({id, html: page, file: id, performers});

test('work SEO checks tie each rendered alias and Chinese title to its Article data', () => {
  const fields = {alternateName: ['片名'], about: [actor]};
  assert.doesNotThrow(() => verify('ABC-123', html(fields, zhLine + actorLine)));
  assert.throws(() => verify('ABC-123', html(fields, actorLine)), /visible work titles/u);
  assert.throws(() => verify('ABC-123', html(fields, zhLine + actorLine.replace(' open', ''))), /visible work aliases/u);
  assert.throws(() => verify('ABC-123', html(fields, zhLine + actorLine), []), /visible work aliases/u);
  assert.throws(() => verify('ABC-123', html({...fields, about: [{...actor, alternateName: ['常見寫法', '曾用名']}]},
    zhLine + actorLine)), /visible work aliases/u);
});

test('every control and retained work omits all new title and performer names', () => {
  for (const id of [...controlWorkIds, ...retainedIds]) {
    assert.deepEqual(workDisplayTitles({id, sourceTitle: '片名', titleJa: '原題'}),
      {zhTitle: '', alternateNames: [], reason: 'preserved'});
    assert.doesNotThrow(() => verify(id, html()));
    assert.throws(() => verify(id, html({alternateName: ['原題']})), /visible work titles/u);
    assert.throws(() => verify(id, html({about: [actor]}, actorLine)), /visible work aliases/u);
  }
});
