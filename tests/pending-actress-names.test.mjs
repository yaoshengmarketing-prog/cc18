import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join, sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import test from 'node:test';
import {collectPendingActressNames, writePendingActressNames} from '../scripts/localization/collect-pending-actress-names.mjs';

const actor = (id, display_name, values = {}) => ({
  stable_actor_id: id, display_name, related_movie_ids: ['one', 'one', 'two'], ...values,
});
const localization = {performers: [
  {source_actor_id: 'b', name_ja: 'かな'},
  {source_actor_id: 'c', name_ja: '久美'},
  {source_actor_id: 'd', name_ja: '八掛うみ', display_name_zh_tw: '八掛海'},
]};
const index = {performers: [actor('b', 'かな'), actor('c', '久美'), actor('d', '八掛海'), actor('a', '甲乙')], movies: [
  {card: {source_release_date: '2026-12-24', release_date: '2027-01-01'}, performer_ids: ['a', 'c']},
  {card: {source_release_date: '2022-01-01'}, performer_ids: ['b']},
]};
const pending = {stable_actor_ids: ['c']};

test('lookup uses stable IDs, counts unique works, and prioritizes recent first leads', () => {
  const {performers} = collectPendingActressNames(localization, index, pending);
  assert.deepEqual(performers.map(({stable_actor_id}) => stable_actor_id), ['a', 'b', 'c']);
  assert.deepEqual(performers[0], {
    stable_actor_id: 'a', primary_name: '甲乙', japanese_name: null, chinese_name: null,
    chinese_status: 'han_primary_only', work_count: 2, lead_within_2_years: true, lead_within_5_years: true,
    reasons: ['missing_localization_record', 'missing_japanese_name'],
  });
  assert.deepEqual(performers[1].reasons, ['primary_name_not_chinese']);
  assert.equal(performers[1].japanese_name, 'かな');
  assert.equal(performers[1].lead_within_2_years, false);
  assert.equal(performers[1].lead_within_5_years, true);
  assert.deepEqual(performers[2].reasons, ['pending_title_name_review']);
  assert.equal(performers[2].lead_within_5_years, false);
});

function fixtureFile(root, path, data) {
  const file = join(root, path);
  mkdirSync(dirname(file), {recursive: true});
  writeFileSync(file, data);
}

test('generated JSON is byte-stable regardless of input order', async (t) => {
  const path = mkdtempSync(join(tmpdir(), 'cc18-pending-'));
  t.after(async () => (await import('node:fs/promises')).rm(path, {recursive: true, force: true}));
  const base = pathToFileURL(path + sep);
  fixtureFile(path, 'data/localization/performers-zh-tw.json', JSON.stringify(localization));
  fixtureFile(path, 'data/localization/performer-title-name-pending.json', JSON.stringify(pending));
  fixtureFile(path, 'data/search-index-v1.json', JSON.stringify(index));
  assert.deepEqual(await writePendingActressNames(base), {count: 3, changed: true});
  const output = join(path, 'data/localization/pending-actress-names.json');
  const first = readFileSync(output);
  fixtureFile(path, 'data/search-index-v1.json', JSON.stringify({performers: [...index.performers].reverse(), movies: [...index.movies].reverse()}));
  assert.deepEqual(await writePendingActressNames(base), {count: 3, changed: false});
  assert.deepEqual(readFileSync(output), first);
});

test('a failed collector subprocess warns and the build continues through SEO', (t) => {
  const path = mkdtempSync(join(tmpdir(), 'cc18-pending-build-'));
  t.after(async () => (await import('node:fs/promises')).rm(path, {recursive: true, force: true}));
  fixtureFile(path, 'scripts/ops/assert-lockfile-install.mjs', 'export function assertLockfileInstall() {}');
  fixtureFile(path, 'scripts/generate-exclusions.mjs', '');
  fixtureFile(path, 'scripts/build-search-index.mjs', 'console.log("search index ready");');
  fixtureFile(path, 'scripts/localization/collect-pending-actress-names.mjs', 'throw new Error("fixture collector failed");');
  fixtureFile(path, 'node_modules/astro/bin/astro.mjs', 'console.log(process.argv[2]);');
  fixtureFile(path, 'scripts/seo/page-title-preflight.mjs', 'console.log("title preflight");');
  fixtureFile(path, 'scripts/postbuild-seo.mjs', 'console.log("SEO complete");');
  copyFileSync(new URL('../scripts/astro-build.mjs', import.meta.url), join(path, 'scripts/astro-build.mjs'));
  const result = spawnSync(process.execPath, [join(path, 'scripts/astro-build.mjs')], {encoding: 'utf8'});
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stderr, /Pending actress names could not be updated:[\s\S]*fixture collector failed/u);
  assert.match(result.stdout, /search index ready\s+check\s+build\s+title preflight\s+SEO complete/u);
});
