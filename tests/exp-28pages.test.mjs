import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync} from 'node:fs';
import test from 'node:test';
import {performerExperimentTimeline, preferredReleaseDate, workExperimentStats} from '../src/lib/exp-28pages.mjs';
import {controlWorkIds} from '../src/lib/control-group.mjs';
import {isProtectedEncyclopediaSupplement, validatePerformerEncyclopedia} from '../src/lib/performer-encyclopedia.mjs';
import {layoutPilotIds} from '../src/lib/layout-pilot.mjs';

const experiment = JSON.parse(readFileSync(new URL('../data/experiments/exp-28pages-20261213.json', import.meta.url), 'utf8'));
const root = new URL('../', import.meta.url);

test('experiment controls keep their page data and never receive treatment', () => {
  const workIds = Object.keys(experiment.workTitles);
  const workRoutes = workIds.map((id) => '/works/' + id.toLowerCase() + '/');
  const actressRoutes = experiment.actresses.map((id) => '/actresses/' + id + '/');
  const protectedWorks = new Set([...controlWorkIds, ...layoutPilotIds, 'WAAA-699', 'CEAD-763', 'ORECS-725', 'TKG-003', 'TKG-004']);
  for (const id of workIds) assert(!protectedWorks.has(id), id);
  for (const route of [...workRoutes, ...actressRoutes]) assert(!Object.hasOwn(experiment.controls, route), route);
  for (const [id, accounts] of Object.entries(experiment.officialSocials)) {
    assert(experiment.actresses.includes(id), id);
    for (const {url, source, checkedAt} of accounts) {
      assert.equal(new URL(url).protocol, 'https:');
      assert.equal(new URL(source).protocol, 'https:');
      assert.match(checkedAt, /^\d{4}-\d{2}-\d{2}$/u);
    }
  }
  const performers = JSON.parse(readFileSync(new URL('data/localization/performers-zh-tw.json', root), 'utf8')).performers;
  const profiles = JSON.parse(readFileSync(new URL('data/localization/performer-profiles.json', root), 'utf8')).profiles;
  for (const [id, expected] of Object.entries(experiment.controlPerformerRecords)) {
    for (const [key, records] of Object.entries({performers, profiles})) {
      const record = records.find((item) => item.source_actor_id === id);
      const hash = record ? createHash('sha256').update(JSON.stringify(record)).digest('hex') : null;
      assert.equal(hash, expected[key], id + ' control record changed in ' + key);
    }
  }
  for (const [route, files] of Object.entries(experiment.controls)) {
    for (const [path, expected] of Object.entries(files)) {
      const url = new URL(path, root);
      if (expected === null && path.startsWith('data/performer-encyclopedia/') && existsSync(url)) {
        const record = validatePerformerEncyclopedia(JSON.parse(readFileSync(url, 'utf8')));
        assert.equal(route, `/actresses/${record.route_segment}/`);
        assert.ok(isProtectedEncyclopediaSupplement(record), route + ' control received a visible encyclopedia');
        continue;
      }
      const hash = existsSync(url) ? createHash('sha256').update(readFileSync(url, 'utf8').replace(/\r\n/gu, '\n')).digest('hex') : null;
      assert.equal(hash, expected, route + ' control content changed at ' + path);
    }
  }
});

test('work statistics compare the same version and keep same-day actor works tied', () => {
  const dvd = {version: 'DVD', minutes: 300};
  const stream = (minutes) => ({version: '配信版', minutes});
  const review = (id, studio) => ({data: {id, studio}});
  const fixture = new Map([['A', {runtimes: [stream(90), dvd]}], ['B', {runtimes: [stream(100)]}], ['C', {runtimes: [dvd]}], ['D', {runtimes: [stream(245)]}]]);
  const target = review('A', 'studio');
  const person = {primary_display_name: '藝名', href: '/actresses/a/', timeline: [
    {catalog_code: 'A', release_date: '2026-10-20'},
    {catalog_code: 'B', release_date: '2026-10-20'},
    {catalog_code: 'C', release_date: '2026-10-01'},
    {catalog_code: 'D', release_date: null},
  ]};
  const result = workExperimentStats(target, [target, review('B', 'studio'), review('C', 'studio'), review('D', 'other')], [person], (id) => fixture.get(id), '2026-12-13');
  assert.deepEqual(result.average, {minutes: 90, version: '配信版', mean: 100, count: 1});
  assert.deepEqual(result.positions, [{name: '藝名', href: '/actresses/a/', position: 2, tied: true}]);
});

test('performer timeline uses official dates to distinguish upcoming from released works', () => {
  const performer = {name_ja: '藝名', timeline: [
    {catalog_code: 'A', release_date: '2026-10-01'},
    {catalog_code: 'B', release_date: '2026-11-01'},
    {catalog_code: 'C', release_date: '2026-12-13'},
  ]};
  const facts = {
    A: {title_ja: 'VR', dates: [{type: 'dvd_release', value: '2026-11-09', source: 0}], performers_ja: ['藝名'], sources: [{label: '片商'}]},
    B: {dates: [{type: 'distribution_start', value: '2026-12-14', source: 0}], performers_ja: ['其他藝名']},
  };
  assert.equal(preferredReleaseDate(facts.A).value, '2026-11-09');
  const timeline = performerExperimentTimeline(performer, (id) => facts[id], () => null, '2026-12-13');
  assert.equal(timeline.latest.catalog_code, 'A');
  assert.deepEqual(timeline.upcoming.map(({catalog_code}) => catalog_code), ['B']);
  assert.equal(timeline.externalCount, 1);
  assert.equal(timeline.works.find(({catalog_code}) => catalog_code === 'A').category, 'VR');
});
