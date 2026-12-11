import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {createOrReadOfficialFacts} from '../scripts/editorial/lib/retain-official-facts.mjs';
import {officialTypes, validateData} from '../scripts/data/data-completeness-audit.mjs';
import {
  PUBLIC_WEB_ATTRIBUTION, VARIANT_LABEL, legacyGrade, performerFields, prohibitedFields, today, validDate,
  validateCorrection, validateSupplement, workFields,
} from '../scripts/data/data-completeness-model.mjs';
import {removeTempTree} from '../scripts/lib/remove-temp-tree.mjs';

const source_url = 'https://api.video.dmm.co.jp/graphql';
const source = {source_url, verified_at: today(), source_grade: 'A'};
const entry = {...source, value: 'LABEL'};
const work = {schema_version: 1, id: 'WORK-001', facts: {label: [entry]}};

test('repository data conforms to provenance and privacy rules', async () => {
  await validateData();
});

test('requires every provenance key and rejects invalid and future dates', () => {
  assert.deepEqual(validateSupplement(work, work.id, workFields), []);
  for (const key of Object.keys(source)) {
    assert.ok(validateSupplement({...work, facts: {label: [{...entry, [key]: undefined}]}}, work.id, workFields).length);
  }
  for (const date of ['2022-02-29', '2024-02-30', '2024-2-29', '9999-01-01']) assert.equal(validDate(date), false);
  assert.equal(validDate('2024-02-29'), true);
});

test('rejects private keys and official-looking measurements taken from retailer pages', () => {
  const values = {facts: {outer: [{real_name: 'x', private_account: 'x', relationship: 'x', health: 'x', value: 'x', source_grade: 'D', attribution: PUBLIC_WEB_ATTRIBUTION}]}};
  assert.equal(prohibitedFields(values).length, 4);
  assert.ok(validateSupplement({...work, facts: {height_cm: [{...source, value: 150}]}}, work.id, performerFields).length);
});

test('accepts verified agency profile routes and rejects lookalikes and unrelated routes', () => {
  const forUrl = (source_url) => ({
    ...work, facts: {height_cm: [{...source, source_url, value: 155}]},
  });
  for (const url of [
    'https://bambi.ne.jp/model.php?id=246',
    'https://dino-j.com/model/kasui-jun/',
    'https://attractive-llc.net/model/',
  ]) {
    assert.equal(legacyGrade(url), 'A', url);
    assert.deepEqual(validateSupplement(forUrl(url), work.id, performerFields), [], url);
  }
  for (const url of [
    'https://bambi.ne.jp.example.org/model.php?id=246',
    'https://bambi.ne.jp@fake.example/model.php?id=246',
    'https://bambi.ne.jp/models.html',
    'https://bambi.ne.jp/model.php?id=246&next=example',
    'https://dino-j.com/news/kasui-jun/',
    'https://attractive-llc.net/works/',
  ]) {
    assert.equal(legacyGrade(url), null, url);
    assert.ok(validateSupplement(forUrl(url), work.id, performerFields).includes('height_cm'), url);
  }
});

test('distinguishes official maker biography evidence from product and editorial sources', () => {
  const errorsFor = (source_url, field = 'height_cm', value = 155) =>
    validateSupplement({...work, facts: {[field]: [{...source, source_url, value}]}}, work.id, performerFields);
  for (const url of [
    'https://s1s1s1.com/actress/detail/806634',
    'https://news.sod.co.jp/adultvideo/whats-new/121005/',
  ]) {
    assert.equal(legacyGrade(url), 'A', url);
    assert.deepEqual(errorsFor(url), [], url);
  }
  for (const url of [
    'https://s1s1s1.com/works/detail/SSIS115',
    'https://news.sod.co.jp/adultvideo/whats-new/102247/',
  ]) {
    assert.equal(legacyGrade(url), 'A', url);
    assert.deepEqual(errorsFor(url, 'debut_work', '作品'), [], url);
    assert.ok(errorsFor(url).includes('height_cm'), url);
  }
  for (const url of [
    'https://s1s1s1.com.example.org/actress/detail/806634',
    'https://s1s1s1.com/actress/detail/806634/work',
    'https://news.sod.co.jp.example.org/adultvideo/whats-new/121005/',
    'https://news.sod.co.jp/adultvideo/whats-new/121006/',
    'https://gravidia.jp/model/286/',
    'http://www.personasm.com/profile233natume.html?uid=0233',
  ]) assert.ok(errorsFor(url).includes('height_cm'), url);
});

test('allows D-grade web sources when marked 網路公開資料整理 and records other writings', () => {
  const web = {
    value: '甲寫法',
    source_url: 'https://example.com/a',
    verified_at: today(),
    source_grade: 'D',
    attribution: PUBLIC_WEB_ATTRIBUTION,
    variants: [{
      value: '乙寫法',
      source_url: 'https://example.com/b',
      verified_at: today(),
      source_grade: 'D',
      label: VARIANT_LABEL,
    }],
  };
  assert.deepEqual(validateSupplement({...work, facts: {label: [web]}}, work.id, workFields), []);
  assert.ok(validateSupplement({...work, facts: {label: [{...web, attribution: undefined}]}}, work.id, workFields).length);
  assert.ok(validateSupplement({...work, facts: {label: [{...entry, source_grade: 'D'}]}}, work.id, workFields).length);
  assert.deepEqual(validateSupplement({
    schema_version: 1,
    id: work.id,
    facts: {height_cm: [{value: 160, source_url: 'https://example.com/height', verified_at: today(), source_grade: 'D', attribution: PUBLIC_WEB_ATTRIBUTION}]},
  }, work.id, performerFields), []);
});

test('correction requires exact evidence, both values, a reason and a git commit', () => {
  const change = {...source, field: 'label', old_value: 'OLD', new_value: 'NEW', corrected_at: today(), reason: 'Verified', commit: 'a'.repeat(40)};
  const correction = {schema_version: 1, id: work.id, correction_history: [change]};
  assert.deepEqual(validateCorrection(correction, work.id, workFields), []);
  for (const key of Object.keys(change)) {
    const partial = {...change};
    delete partial[key];
    assert.ok(validateCorrection({...correction, correction_history: [partial]}, work.id, workFields).length, key);
  }
  const webChange = {...change, source_url: 'https://example.com/fix', source_grade: 'D', attribution: PUBLIC_WEB_ATTRIBUTION};
  assert.deepEqual(validateCorrection({...correction, correction_history: [webChange]}, work.id, workFields), []);
  assert.ok(validateCorrection({...correction, correction_history: [{...webChange, attribution: undefined}]}, work.id, workFields).length);
});

test('official types require exact labels and allow overlapping flags', () => {
  assert.deepEqual(officialTypes(['VR専用', '総集編', 'ドラマ']), ['vr', 'compilation']);
  assert.deepEqual(officialTypes(['DVD', 'VR風', '特選']), []);
});

test('refresh can create facts while an existing official file and its supplement retain their bytes', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'cc18-facts-retention-'));
  try {
    const path = join(dir, 'official-facts', 'WORK-001.json');
    const supplementalDir = join(dir, 'official-facts-extra');
    mkdirSync(supplementalDir);
    const supplemental = join(supplementalDir, 'WORK-001.json');
    writeFileSync(supplemental, JSON.stringify(work));
    const first = {title_ja: 'original'};
    assert.equal(createOrReadOfficialFacts(path, first).created, true);
    const before = readFileSync(path);
    assert.deepEqual(createOrReadOfficialFacts(path, {title_ja: 'different'}), {facts: first, created: false});
    assert.deepEqual(readFileSync(path), before);
    assert.equal(readFileSync(supplemental, 'utf8'), JSON.stringify(work));
  } finally {
    await removeTempTree(dir);
  }
});

test('the refresh brief cannot target a retained data directory', () => {
  const result = spawnSync(process.execPath, [
    'scripts/editorial/refresh-page-facts.mjs', '--worktree=.', '--id=WORK-001',
    '--out=data/official-facts-extra/WORK-001.json',
  ], {encoding: 'utf8'});
  assert.equal(result.status, 2);
  assert.match(result.stderr, /--out must use a separate path/);
});
