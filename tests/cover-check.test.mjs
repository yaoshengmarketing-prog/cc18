import assert from 'node:assert/strict';
import {test} from 'node:test';
import legacy from '../data/cover-comparison-pilot.json' with {type: 'json'};
import verified from '../data/cover-comparison-verified.json' with {type: 'json'};
import {batchThreeProtectedPaths} from '../src/lib/batch-three-protection.mjs';
import {excludedIds} from '../src/lib/exclusions.mjs';
import {coverGrade, getCoverComparison} from '../src/lib/cover-check.mjs';


test('cover score grade boundaries and invalid values', () => {
  for (const [score, grade] of [
    [0, '落差明顯'], [69, '落差明顯'], [70, '微幅修圖'], [84, '微幅修圖'],
    [85, '高還原'], [100, '高還原'], [-1, null], [101, null], [84.5, null],
  ]) assert.equal(coverGrade(score), grade, String(score));
});

test('cover comparisons stay off protected and excluded work routes', () => {
  const protectedCodes = [...batchThreeProtectedPaths].flatMap((path) => {
    const code = /^\/works\/([^/]+)\/$/u.exec(path)?.[1];
    return code ? [code.toUpperCase()] : [];
  });
  for (const code of [...protectedCodes, ...excludedIds()]) {
    assert.equal(getCoverComparison(code), null, code);
    assert(!Object.hasOwn(verified, code), code);
  }
});

test('verified comparisons use distinct same-product stills and keep legacy content', () => {
  const officialImage = /^https:\/\/(?:awsimgsrc\.dmm\.co\.jp\/pics_dig\/digital\/video\/|deeps\.net\/item\/|cdn\.up-timely\.com\/image\/)/u;
  const fanzaImage = /\/video\/([a-z0-9]+)\/\1(?:pl|jp-[1-9]\d*)\.jpg$/u;
  const notes = new Set();
  for (const [code, entry] of Object.entries(verified)) {
    const comparison = getCoverComparison(code);
    assert(comparison, code);
    assert(coverGrade(entry.score), code);
    assert.match(entry.checked_at, /^\d{4}-\d{2}-\d{2}$/u, code);
    assert(entry.samples.length >= 2 && entry.samples.length <= 3, code);
    assert.equal(new Set([comparison.cover, ...entry.samples]).size, entry.samples.length + 1, code);
    assert(entry.conclusion.trim() && !/依據樣品圖比對|僅供參考|未觀看正片/u.test(entry.conclusion), code);
    assert(!notes.has(entry.conclusion), code);
    notes.add(entry.conclusion);
    for (const image of [comparison.cover, ...entry.samples]) assert.match(image, officialImage, code);
    if (legacy[code]) {
      for (const key of ['note', 'source', 'cover', 'sample', 'source_label']) {
        assert.equal(comparison[key], legacy[code][key], code);
      }
    } else {
      const cid = comparison.cover.match(fanzaImage)?.[1];
      assert(cid, code);
      assert.equal(new URL(comparison.source).searchParams.get('id'), cid, code);
      for (const sample of entry.samples) assert.equal(sample.match(fanzaImage)?.[1], cid, code);
    }
  }
});
