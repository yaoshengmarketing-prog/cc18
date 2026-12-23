import assert from 'node:assert/strict';
import test from 'node:test';
import {formatPerformerTitleName, performerPageTitleName} from '../src/lib/performer-title-name.mjs';

const cases = [
  ['不同寫法並列，原名去空白', '西宮夢', '西宮 ゆめ', '西宮夢（西宮ゆめ）'],
  ['同名只顯示一次', '波多野結衣', '波多野結衣', '波多野結衣'],
  ['只差空白視為同名', '波多野結衣', '波多野　結衣', '波多野結衣'],
  ['保留中文主名的空白', '波多野 結衣', '波多野結衣', '波多野 結衣'],
  ['新舊字形視為不同', '三上悠亞', '三上悠亜', '三上悠亞（三上悠亜）'],
  ['繁簡字形視為不同', '末廣純', '末広純', '末廣純（末広純）'],
  ['無日文原名', '中文藝名', null, '中文藝名'],
  ['空白原名視為缺欄', '中文藝名', '　 ', '中文藝名'],
  ['含假名的主名', '柊もみじ', '柊もみじ', '柊もみじ'],
  ['羅馬字主名', 'JULIA', 'ジュリア', 'JULIA'],
  ['已有半形括號', '中文藝名(舊名)', '日文藝名', '中文藝名(舊名)'],
];
for (const [label, primary, japanese, expected] of cases) {
  test(label, () => assert.equal(formatPerformerTitleName(primary, japanese), expected));
}
test('重複執行保留原有全形括號', () => {
  const name = formatPerformerTitleName('八掛海', '八掛うみ');
  assert.equal(name, '八掛海（八掛うみ）');
  assert.equal(formatPerformerTitleName(name, '八掛うみ'), name);
});
test('保護頁、待釐清名單和 noindex 頁沿用既有標題路徑', () => {
  const performer = {
    href: '/actresses/cc18-tv-actor-999999/',
    stable_performer_id: 'cc18.tv:actor:999999',
    index_decision: 'INDEX_READY',
    primary_display_name: '西宮夢',
  };
  assert.equal(performerPageTitleName(performer, '西宮ゆめ'), '西宮夢（西宮ゆめ）');
  for (const overrides of [
    {href: '/actresses/cc18-tv-actor-1122/'},
    {stable_performer_id: 'cc18.tv:actor:19047'},
    {index_decision: 'NOINDEX_THIN'},
    {primary_display_name: '西宮ゆめ'},
  ]) {
    assert.equal(performerPageTitleName({...performer, ...overrides}, '西宮ゆめ'), undefined);
  }
});
