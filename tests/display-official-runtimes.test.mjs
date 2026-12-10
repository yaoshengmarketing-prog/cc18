import test from 'node:test';
import assert from 'node:assert/strict';
import {displayOfficialRuntimes} from '../src/lib/display-official-runtimes.mjs';

test('versioned official runtime overrides stale DVD copy and keeps the streaming edition', () => {
  const dvd = {version:'DVD', minutes:120};
  const streaming = {version:'配信版', minutes:117};
  assert.equal(displayOfficialRuntimes([dvd, streaming, streaming], 119), 'DVD 120分、配信版 117分');
  assert.equal(displayOfficialRuntimes([streaming], 120), '配信版 117分、DVD 120分');
  assert.equal(displayOfficialRuntimes([{version:'官方頁', minutes:125}, streaming]), '官方頁 125分、配信版 117分');
});
