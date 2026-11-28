import assert from 'node:assert/strict';
import {readdir, readFile} from 'node:fs/promises';
import test from 'node:test';
import {validateOfficialSeries} from '../src/lib/official-series-policy.mjs';

const base = () => ({
  schema_version: 1,
  stable_series_id: 'cc18.tv:series:1',
  studio: '片商',
  official_name: '系列名',
  official_url: 'https://example.com/series/1',
  official_entry_count: 10,
  entry_count_scope: '含總集編與預約作品',
  list_pages: ['1–10'],
  checked_at: '2026-11-29',
  examples: [{code: 'ABC-001', url: 'https://example.com/works/ABC001', release_date: '2026-11-01', note: '說明'}],
});

test('valid official series passes and malformed ones throw', () => {
  assert.doesNotThrow(() => validateOfficialSeries(base()));
  const cases = [
    (r) => { r.stable_series_id = 'series-1'; },
    (r) => { r.official_url = 'http://example.com'; },
    (r) => { r.official_entry_count = 0; },
    (r) => { r.checked_at = '2026-02-30'; },
    (r) => { r.entry_count_scope = ''; },
    (r) => { r.examples[0].url = 'ftp://x'; },
    (r) => { r.examples[0].code = 'abc'; },
  ];
  for (const mutate of cases) {
    const record = base();
    mutate(record);
    assert.throws(() => validateOfficialSeries(record));
  }
});

test('every committed official-series file validates and is named after its series ID', async () => {
  const dir = new URL('../data/official-series/', import.meta.url);
  for (const file of (await readdir(dir)).filter((name) => name.endsWith('.json'))) {
    const record = JSON.parse(await readFile(new URL(file, dir), 'utf8'));
    assert.doesNotThrow(() => validateOfficialSeries(record, file));
    assert.equal(file, `${record.stable_series_id.replace(':series:', '-series-')}.json`);
  }
});
