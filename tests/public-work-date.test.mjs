import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolvePublicWorkDate, publicWorkDateLabel} from '../src/lib/public-work-date.mjs';
import {loadPublishedMovieCardCatalog} from '../src/lib/movie-master.mjs';
import {loadAggregateCatalog} from '../src/lib/aggregate-catalog.mjs';
import {loadSeriesCatalog} from '../src/lib/series-catalog.mjs';

test('verified official release wins over the source date and moves SDDE-773 to December', async () => {
  const facts = JSON.parse(await readFile(new URL('../data/official-facts/SDDE-773.json', import.meta.url), 'utf8'));
  assert.deepEqual(resolvePublicWorkDate('2026-11-10', facts, 'SDDE-773'), {
    release_date: '2026-12-03', date_source: 'official_release',
  });
  const cards = await loadPublishedMovieCardCatalog();
  const card = cards.cards.find(({catalog_code: code}) => code === 'SDDE-773');
  assert.equal(card.release_date, '2026-12-03');
  assert.equal(card.source_release_date, '2026-11-10');
  const aggregates = await loadAggregateCatalog();
  assert.equal(aggregates.months.find(({key}) => key === '2026-12').public_works.some(({catalog_code}) => catalog_code === 'SDDE-773'), true);
  assert.equal(aggregates.months.find(({key}) => key === '2026-11').public_works.some(({catalog_code}) => catalog_code === 'SDDE-773'), false);
  assert.match(aggregates.ordered_by_work.find(({stable_movie_id}) => stable_movie_id === 'cc18:SDDE-773').links.find(({type}) => type === 'months').label, /2026-12 發行月份/);
});

test('source-only dates keep their source label and both date sources sort chronologically', () => {
  const source = resolvePublicWorkDate('2026-11-10', null, 'TEST-001');
  const official = resolvePublicWorkDate('2026-11-10', {
    id: 'TEST-002', fetch_status: 'read', dates: [{type: 'official_release', value: '2026-12-03', source: 0}],
    sources: [{url: 'https://example.com/work', checked_at: '2026-11-29'}],
  }, 'TEST-002');
  assert.equal(publicWorkDateLabel(source), '來源檔收錄');
  assert.equal(publicWorkDateLabel(official), '官方發售日');
  assert.deepEqual([source, official].sort((a, b) => b.release_date.localeCompare(a.release_date)), [official, source]);
});

test('public series sorting follows resolved dates for both official and source-only works', async () => {
  const catalog = await loadSeriesCatalog();
  for (const series of catalog.series) {
    const dates = series.public_works.map((card) => card.release_date);
    assert.deepEqual(dates, [...dates].sort().reverse(), series.stable_series_id);
  }
  const changed = catalog.series.find(({stable_series_id}) => stable_series_id === 'cc18.tv:series:19413');
  assert.ok(changed.public_works.some(({date_source}) => date_source === 'official_release'));
  assert.ok(catalog.series.some(({public_works}) => public_works.some(({date_source}) => date_source === 'source_record')));
});
