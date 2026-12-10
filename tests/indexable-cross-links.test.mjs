import test from 'node:test';
import assert from 'node:assert/strict';
import {indexableCrossLinks} from '../src/lib/indexable-cross-links.mjs';

test('cross-links only include existing indexable targets with unique non-self routes', () => {
  const ready = {href:'/series/one/', index_decision:'INDEX_READY'};
  assert.deepEqual(indexableCrossLinks('/actresses/one/', [
    undefined, ready, {...ready}, {href:'/series/thin/', index_decision:'NOINDEX_THIN'},
    {href:'/actresses/one/', index_decision:'INDEX_READY'},
  ]), [ready]);
});
