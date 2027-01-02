import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validateSourceForPublication, restoreSourceRelations} from '../scripts/publish/source-preflight.mjs';
import {performerDictionary, validatePerformerRelations} from '../scripts/build-movie-master.mjs';

const source = JSON.parse(await readFile(new URL('../data/source-records/DSOD-067.json', import.meta.url), 'utf8'));
const localization = JSON.parse(await readFile(new URL('../data/localization/performers-zh-tw.json', import.meta.url), 'utf8'));
const ofjeCredit = JSON.parse(await readFile(new URL('./fixtures/source-preflight/ofje-667-performer.json', import.meta.url), 'utf8'));
const midaCredit = JSON.parse(await readFile(new URL('./fixtures/source-preflight/mida-913-performer.json', import.meta.url), 'utf8'));
const check = (record) => validateSourceForPublication({movieId: source.id, source: record, localization});
test('excluded source fails publication preflight', () => {
  assert.throws(() => validateSourceForPublication({movieId: 'DSOD-093', source: {id: 'DSOD-093'}, localization}), /excluded work/);
});
test('known publishable source passes before paid generation without changing source names', () => {
  const before = JSON.stringify(source);
  check(source);
  assert.equal(JSON.stringify(source), before);
});
test('missing performer identities fail early instead of reaching image generation', () => {
  const invalid = structuredClone(source);
  invalid.source_relations.performers = [];
  assert.throws(() => check(invalid), /performer relation count mismatch/);
});
test('OFJE-667 accepts the recorded actor credit and rejects an unlisted spelling', () => {
  const record = {...structuredClone(source), id: 'OFJE-667'};
  const relation = {...ofjeCredit, observed_at: record.fetched_at};
  record.actress = [relation.source_name];
  record.source_relations.performers = [relation];
  const preflight = () => validateSourceForPublication({movieId: record.id, source: record, localization});
  const before = structuredClone(record);
  preflight();
  assert.deepEqual(record, before);

  relation.source_name = '未核對姓名';
  record.actress = [relation.source_name];
  assert.throws(preflight, /localization source_name differs from the source relation/);
});
test('MIDA-913 and the older credits for actor 53477 preserve source text and use the approved Chinese name', async () => {
  const existing = JSON.parse(await readFile(new URL('../data/source-records/MIDA-844.json', import.meta.url), 'utf8'));
  const incoming = structuredClone(existing);
  incoming.id = 'MIDA-913';
  incoming.fetched_at = midaCredit.observed_at;
  incoming.actress = [midaCredit.source_name];
  incoming.source_relations.performers = [{...midaCredit}];
  for (const record of [existing, incoming]) {
    validateSourceForPublication({movieId: record.id, source: record, localization});
    const {sourceProjection, displayProjection} = validatePerformerRelations({
      catalogCode: record.id, source: record, isPublished: true,
      localizations: performerDictionary(localization), usedPerformerIds: new Set(),
    });
    assert.deepEqual(sourceProjection, record.source_relations.performers);
    assert.equal(displayProjection[0].display_name, '井上桃');
    assert.equal(displayProjection[0].name_ja, '井上もも');
  }
  incoming.actress[0] = incoming.source_relations.performers[0].source_name = '未核對姓名';
  assert.throws(() => validateSourceForPublication({movieId: incoming.id, source: incoming, localization}),
    /localization source_name differs from the source relation/);
});
test('legacy missing series array fails early and cannot be guessed from a name', () => {
  const invalid = structuredClone(source);
  delete invalid.source_relations.series;
  assert.throws(() => check(invalid), /series relations must be an array/);
});
test('a source for another movie is rejected', () => {
  assert.throws(() => check({...source, id: 'OTHER-001'}), /identity mismatch/);
});
test('legacy relations can be repaired from an unchanged source without replacing prose', () => {
  const legacy = structuredClone(source);
  delete legacy.source_relations;
  const repaired = restoreSourceRelations({source: legacy, fresh: source, localization});
  check(repaired);
  assert.equal(repaired.description, legacy.description);
  assert.equal(legacy.source_relations, undefined);
});
test('a changed performer or title requires review instead of silently modifying facts', () => {
  for (const key of ['actress', 'title']) {
    const fresh = {...source, [key]: key === 'actress' ? ['另一位演員'] : '另一部作品'};
    assert.throws(() => restoreSourceRelations({source, fresh, localization}), /refreshed source changed/);
  }
});
