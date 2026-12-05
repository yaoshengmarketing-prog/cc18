import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, readdir} from 'node:fs/promises';

// 踩坑 #25、#35：發布前會跑百科測試；測試若把某位女優的「公開作品數」寫死成確切數字，
// 只要佇列裡下一部是這位女優的作品，發布前檢查就會紅，該頁不會推上 main。
// 公開作品數只能查下限（>=），不可用 equal／strictEqual／deepEqual／deepStrictEqual 比對確切數字。
const EQUALITY_ASSERTIONS = new Set(['equal', 'strictEqual', 'deepEqual', 'deepStrictEqual']);
const COUNT_EXPRESSION = /(?:public_work_count|on_site_codes\s*\.\s*length)/u;
const NUMERIC_LITERAL = /^\d+(?:\.\d+)?$/u;

// 找出原始碼中每個 assert.<method>(...) 呼叫，回傳方法名與各參數（以最外層逗號切開）。
const assertionCalls = (source) => {
  const calls = [];
  const callPattern = /\bassert\s*\.\s*(\w+)\s*\(/gu;
  let match;
  while ((match = callPattern.exec(source))) {
    const open = match.index + match[0].length - 1;
    let depth = 0;
    let quote = null;
    const args = [];
    let current = '';
    let end = open;
    for (let i = open; i < source.length; i += 1) {
      const ch = source[i];
      if (quote) {
        current += ch;
        if (ch === '\\') { current += source[i + 1] ?? ''; i += 1; }
        else if (ch === quote) quote = null;
        continue;
      }
      if (ch === '\'' || ch === '"' || ch === '`') { quote = ch; current += ch; continue; }
      if (ch === '(' || ch === '[' || ch === '{') {
        depth += 1;
        if (depth === 1) continue;
      } else if (ch === ')' || ch === ']' || ch === '}') {
        depth -= 1;
        if (depth === 0) { end = i; break; }
      }
      if (ch === ',' && depth === 1) { args.push(current.trim()); current = ''; continue; }
      current += ch;
    }
    if (current.trim()) args.push(current.trim());
    calls.push({method: match[1], args, line: source.slice(0, match.index).split('\n').length, text: source.slice(match.index, end + 1)});
  }
  return calls;
};

export const findExactWorkCountAssertions = (source) => assertionCalls(source)
  .filter(({method, args}) => EQUALITY_ASSERTIONS.has(method)
    && args.length >= 2
    && ((COUNT_EXPRESSION.test(args[0]) && NUMERIC_LITERAL.test(args[1]))
      || (NUMERIC_LITERAL.test(args[0]) && COUNT_EXPRESSION.test(args[1]))))
  .map(({line, text}) => ({line, call: text.replace(/\s+/gu, ' ').slice(0, 160)}));

test('發布前會跑的百科測試不可把公開作品數寫死成確切數字', async () => {
  const dir = new URL('./', import.meta.url);
  const files = (await readdir(dir)).filter((name) => /^performer-encyclopedia.*\.test\.mjs$/u.test(name));
  assert.ok(files.includes('performer-encyclopedia.test.mjs'));
  const problems = [];
  for (const name of files) {
    const source = await readFile(new URL(name, dir), 'utf8');
    for (const hit of findExactWorkCountAssertions(source)) problems.push(`${name}:${hit.line} ${hit.call}`);
  }
  assert.deepEqual(problems, [], `百科測試寫死公開作品數，新發布會讓發布前檢查變紅：\n${problems.join('\n')}`);
});

test('guard 能抓到舊寫法（5509 寫死 0 部）', () => {
  const old = `
    for (const [id, minCount] of [[30368, 2], [5509, 0]]) {
      assert.ok(Number.isInteger(person.public_work_count) && person.public_work_count >= minCount);
      if (id === 5509) assert.equal(person.public_work_count, 0);
    }`;
  assert.equal(findExactWorkCountAssertions(old).length, 1);
  const multiline = `assert.strictEqual(\n  person.public_work_count,\n  2,\n);`;
  assert.equal(findExactWorkCountAssertions(multiline).length, 1);
  const reversed = `assert.equal(1, person.public_work_count);`;
  assert.equal(findExactWorkCountAssertions(reversed).length, 1);
  const ok = `assert.ok(Number.isInteger(person.public_work_count) && person.public_work_count >= 2);
    assert.equal(person.public_work_count, person.public_works.length);
    assert.equal(person.index_decision, 'INDEX_READY');`;
  assert.equal(findExactWorkCountAssertions(ok).length, 0);
});
