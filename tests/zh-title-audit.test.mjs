import test from 'node:test';
import assert from 'node:assert/strict';
import {titleIssues, minorEvidence} from '../scripts/data/audit-zh-titles.mjs';

test('title inventory distinguishes missing, code-only and a Japanese title containing Han', () => {
  assert.deepEqual(titleIssues({id: 'TEST-123', title: ' '}), ['missing']);
  assert.deepEqual(titleIssues({id: 'TEST-123', title: 'TEST123'}), ['code-only']);
  const issues = titleIssues({id: 'TEST-123', title: '二人の物語', titleJa: '二人の物語'});
  assert.ok(issues.includes('same-as-ja'));
  assert.ok(issues.includes('kana-outside-cast'));
  assert.deepEqual(titleIssues({id: 'TEST-123', title: 'TEST-123 兩人的故事'}), []);
});

test('known Japanese cast names do not count as an untranslated title', () => {
  assert.deepEqual(titleIssues({id: 'TEST-123', title: '兩人的故事 ひかり', performerNames: ['ひかり']}), []);
  assert.ok(titleIssues({id: 'TEST-123', title: '兩人的物語ものがたり ひかり', performerNames: ['ひかり']}).includes('kana-outside-cast'));
});

test('simplified hints are repeatable and do not trigger on traditional forms', () => {
  for (let n = 0; n < 3; n++) {
    assert.ok(titleIssues({id: 'TEST-123', title: '闪耀的故事'}).includes('simplified-hint'));
    assert.deepEqual(titleIssues({id: 'TEST-123', title: '閃耀的故事'}), []);
  }
});

test('age review distinguishes official evidence from source text and permits adult/generic settings', () => {
  for (const marker of ['高校生', '中学生', '小学生', 'JK', 'JC', 'JS', '未滿18歲', 'ＪＫ']) {
    assert.equal(minorEvidence({title_ja: marker}), 'official-minor', marker);
  }
  for (const setting of ['大學生', '學生', '制服', '校園風格', '阿姨', '義妹', '嬌小']) {
    assert.equal(minorEvidence({title_ja: setting}), '', setting);
  }
  assert.equal(minorEvidence({}, {}, {title: '高校生'}), 'source-age-review');
  assert.equal(minorEvidence({}, {facts: {tags: [{value: ['女子校生'], source_grade: 'A'}]}}), 'official-minor');
  assert.equal(minorEvidence({}, {facts: {tags: [{value: ['女子校生'], source_grade: 'D'}]}}), '');
});
