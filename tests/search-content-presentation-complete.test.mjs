import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import test from 'node:test';

test('search-content presentation has no strings cut at multiples of 40', () => {
  const directory = new URL('../data/search-content/', import.meta.url);
  const truncated = [];

  for (const filename of readdirSync(directory).filter((name) => name.endsWith('.json')).sort()) {
    const content = JSON.parse(readFileSync(new URL(filename, directory), 'utf8'));
    for (const value of content.quick_decision?.presentation ?? []) {
      const length = [...value].length;
      // Count both characters and the UTF-16 units the previous writer used.
      if (length > 0 && (length % 40 === 0 || value.length % 40 === 0) && !/[。；！？）」]$/u.test(value)) {
        truncated.push(filename.slice(0, -5) + ' ' + JSON.stringify(value));
      }
    }
  }

  assert.equal(truncated.length, 0, 'Truncated quick_decision.presentation entries:\n' + truncated.join('\n'));
});
