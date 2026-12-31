import assert from 'node:assert/strict';
import test from 'node:test';
import pending from '../data/localization/performer-title-name-pending.json' with {type: 'json'};
import {formatPageTitle} from '../src/lib/site-brand.mjs';
import {expandWorkTitle, workTitlePerformerName} from '../src/lib/work-title-performer-name.mjs';

const performer = {stable_performer_id: 'cc18.tv:actor:1000000', primary_display_name: '大槻響', index_decision: 'INDEX_READY'};
const input = {code: 'DSOD-165', performer, japaneseName: '大槻 ひびき'};
const name = workTitlePerformerName(input);
const display = (subject, options = {}) => expandWorkTitle(subject, name, {maxLength: 70, ...options});

test('single title and duo phrasing expand only the lead’s complete name', () => {
  assert.equal(display('DSOD-165 大槻響｜作品評析'), 'DSOD-165 大槻響（大槻ひびき）｜作品評析');
  assert.equal(display('大槻響、依本詩織｜作品評析'), '大槻響（大槻ひびき）、依本詩織｜作品評析');
  assert.equal(display('大槻響與依本詩織的設定'), '大槻響（大槻ひびき）與依本詩織的設定');
  assert.equal(display('依本詩織的設定'), '依本詩織的設定');
  for (const original of ['小大槻響｜介紹', '大槻響子｜介紹', '大槻響（大槻ひびき）｜介紹', '大槻響 (大槻ひびき)｜介紹', '（大槻響）｜介紹']) {
    assert.equal(display(original), original);
  }
  assert.equal(display('大槻響與子｜介紹', {overlappingNames: ['大槻響與子']}), '大槻響與子｜介紹');
});

test('same name, missing evidence, pending, noindex, and protected works keep their existing text', () => {
  for (const overrides of [
    {japaneseName: ' 大槻 響 '}, {japaneseName: null}, {performer: undefined}, {code: 'MMPB-144'},
    {performer: {...performer, stable_performer_id: pending.stable_actor_ids[0]}},
    {performer: {...performer, index_decision: 'NOINDEX'}},
    {performer: {...performer, primary_display_name: '大槻ひびき'}},
  ]) {
    assert.equal(workTitlePerformerName({...input, ...overrides}), undefined);
  }
});

test('approved spelling expands without dropping the previously rendered original name', () => {
  const candidate = workTitlePerformerName({
    code: 'DASS-737',
    performer: {...performer, stable_performer_id: 'cc18.tv:actor:26800', primary_display_name: '倉本蓳'},
    japaneseName: '倉本すみれ',
  });
  assert.equal(expandWorkTitle('DASS-737 倉本蓳｜作品評析', candidate, {maxLength: 70}),
    'DASS-737 倉本蓳（倉本すみれ）｜作品評析');
  assert.equal(expandWorkTitle('倉本堇｜作品評析', candidate, {maxLength: 70}), '倉本堇（倉本すみれ）｜作品評析');
});

test('limits count complete rendered titles, including the brand affix and Unicode characters', () => {
  const short = '大槻響｜' + '𠮷'.repeat(43);
  const long = short + '字';
  const maxLength = [...formatPageTitle(display(short))].length;
  assert.ok(display(short, {maxLength, branded: true}).includes('（大槻ひびき）'));
  assert.equal(display(long, {maxLength, branded: true}), long);
  assert.ok(display(long, {maxLength, branded: false}).includes('（大槻ひびき）'));
  const seventy = '大槻響｜' + '字'.repeat(59);
  assert.equal([...display(seventy)].length, 70);
  assert.equal(display(seventy + '字'), seventy + '字');
});

test('approved cast names expand in order beside another name, including a Romanized stage name', () => {
  const first = workTitlePerformerName({
    code: 'DSOD-134',
    performer: {...performer, stable_performer_id: 'cc18.tv:actor:25698', primary_display_name: '有岡美羽'},
  });
  const second = workTitlePerformerName({
    code: 'DSOD-134',
    performer: {...performer, stable_performer_id: 'cc18.tv:actor:29933', primary_display_name: '百永紗里奈'},
    japaneseName: '百永さりな',
  });
  const formatted = [first, second].reduce((text, candidate) => expandWorkTitle(text, candidate, {maxLength: 70}),
    '有岡美羽與百永紗里奈，親友聚會後的獨占心');
  assert.equal(formatted, '有岡美羽（有岡みう）與百永紗里奈（百永さりな），親友聚會後的獨占心');

  const romanized = workTitlePerformerName({
    code: 'MIDA-865',
    performer: {...performer, stable_performer_id: 'cc18.tv:actor:27219', primary_display_name: 'UNPAI'},
  });
  assert.equal(expandWorkTitle('UNPAI｜深夜泳池', romanized, {maxLength: 70}), 'UNPAI（うんぱい）｜深夜泳池');
});
