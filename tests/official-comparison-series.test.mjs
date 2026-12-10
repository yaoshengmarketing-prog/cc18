import test from 'node:test';
import assert from 'node:assert/strict';
import {sharesOfficialSeries} from '../src/lib/official-comparison-series.mjs';

test('requires both official series names and a shared maker', () => {
  const reference = {series_status:'listed', series:'Series A', maker:'Maker'};
  assert.equal(sharesOfficialSeries(reference, {...reference}), true);
  assert.equal(sharesOfficialSeries(reference, {...reference, series:'Series B'}), false);
  assert.equal(sharesOfficialSeries(reference, {...reference, maker:'Different'}), false);
  assert.equal(sharesOfficialSeries(reference, {...reference, maker:null}), false);
  assert.equal(sharesOfficialSeries(reference, {...reference, series_status:'unlisted'}), false);
  assert.equal(sharesOfficialSeries(reference, undefined), false);
});
