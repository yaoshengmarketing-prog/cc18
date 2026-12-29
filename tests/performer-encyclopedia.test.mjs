import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, readdir} from 'node:fs/promises';
import {loadPerformerEncyclopedias, validatePerformerEncyclopedia, encyclopediaIndexDecision} from '../src/lib/performer-encyclopedia.mjs';
import {loadPerformerCatalog, performerIndexDecision} from '../src/lib/performer-catalog.mjs';

const forbidden = /線上看|免費看|幼女|蘿莉|ロリ|JK|像學生/u;

test('verified encyclopedias preserve their routes and lead picks', async () => {
  const records = await loadPerformerEncyclopedias({includeProtectedSupplements: true});
  const files = (await readdir(new URL('../data/performer-encyclopedia/', import.meta.url))).filter((name) => name.endsWith('.json'));
  assert.ok(records.length >= 10);
  assert.equal(records.length, files.length);
  for (const record of records) {
    assert.equal(record.route_segment, `cc18-tv-actor-${record.stable_performer_id.split(':').at(-1)}`);
    const works = new Map(record.filmography.map((work) => [work.code, work]));
    for (const pick of record.picks) assert.equal(works.get(pick.code)?.kind, 'lead');
    const editorial = [record.status.label, record.status.summary,
      ...record.picks.flatMap((pick) => [pick.slot, pick.why, pick.fit]),
      ...record.career.map((event) => event.text),
      ...record.faq.flatMap((item) => [item.q, item.a]),
      ...record.about.notes.map((note) => note.text),
      ...record.similar.map((person) => person.reason)];
    for (const value of editorial) assert.doesNotMatch(value, forbidden, record.route_segment);
  }
  const invalid = structuredClone(records[0]);
  invalid.picks[0].code = 'NOT-A-LEAD';
  assert.throws(() => validatePerformerEncyclopedia(invalid), /must be a lead/u);
});

test('encyclopedias can omit a headshot, but supplied headshots must be complete', () => {
  const record = {
    schema_version: 'performer-encyclopedia-v1',
    stable_performer_id: 'cc18.tv:actor:1',
    route_segment: 'cc18-tv-actor-1',
    identity: {zh_main: '測試演員'},
    filmography: [],
    picks: [],
  };
  const headshot = {src: '/test.jpg', alt: '測試演員頭像', credit: '測試來源', width: 240, height: 240};
  assert.equal(validatePerformerEncyclopedia(record), record);
  assert.deepEqual(validatePerformerEncyclopedia({...record, headshot}).headshot, headshot);
  assert.throws(() => validatePerformerEncyclopedia({...record, headshot: {}}), /invalid headshot\.src/u);
  assert.throws(() => validatePerformerEncyclopedia({...record, headshot: {...headshot, width: 0}}), /invalid headshot\.width/u);
});

test('encyclopedia index path leaves ordinary performer decisions intact', async () => {
  assert.deepEqual(performerIndexDecision(1), {decision: 'NOINDEX_THIN', reason: 'ONLY_ONE_PUBLIC_WORK'});
  assert.deepEqual(performerIndexDecision(2), {decision: 'INDEX_READY', reason: 'HAS_MULTIPLE_PUBLIC_WORKS'});
  assert.deepEqual(encyclopediaIndexDecision({}), {decision: 'INDEX_READY', reason: 'HAS_VERIFIED_ENCYCLOPEDIA'});
  const catalog = await loadPerformerCatalog();
  const mikami = catalog.performers.find((person) => person.stable_performer_id === 'cc18.tv:actor:3941');
  // Backfill now publishes Mikami's catalogue; the encyclopedia decision must hold at any count.
  assert.ok(Number.isInteger(mikami.public_work_count) && mikami.public_work_count >= 0);
  assert.equal(mikami.index_decision, 'INDEX_READY');
  assert.equal(mikami.index_reason, 'HAS_VERIFIED_ENCYCLOPEDIA');
  // 已核實百科的女優，公開作品數會隨新發布增加（美谷朱音 30368 已有 HMN-746、HMN-634、HMN-506 等；
  // 高橋聖子 5509 的 MIDV-099、MIDV-010、MIDE-850、MIDE-709、SSNI-356、MIDE-489 也在發布佇列中）。
  // 作品數只能查下限，不可寫死確切數字；有已核實百科時，作品數量不論是 0 還是多部，索引決策都要維持 INDEX_READY。
  for (const [id, minCount] of [[30368, 2], [5509, 0]]) {
    const person = catalog.performers.find((item) => item.stable_performer_id === `cc18.tv:actor:${id}`);
    assert.ok(Number.isInteger(person.public_work_count) && person.public_work_count >= minCount, `actor ${id} public_work_count`);
    assert.equal(person.index_decision, 'INDEX_READY');
    assert.equal(person.index_reason, 'HAS_VERIFIED_ENCYCLOPEDIA');
  }
  // 每一份已核實百科都要走百科索引決策，且作品數必須等於該女優實際公開作品清單的長度
  // （作品數若和清單對不上，才是產生目錄的程式有 bug）。
  const encyclopedias = await loadPerformerEncyclopedias();
  assert.ok(encyclopedias.length >= 10);
  for (const record of encyclopedias) {
    const person = catalog.performers.find((item) => item.stable_performer_id === record.stable_performer_id);
    assert.ok(person, `${record.stable_performer_id} missing from performer catalog`);
    assert.ok(person.encyclopedia, `${record.stable_performer_id} lost its verified encyclopedia`);
    assert.equal(person.index_decision, 'INDEX_READY', record.stable_performer_id);
    assert.equal(person.index_reason, 'HAS_VERIFIED_ENCYCLOPEDIA', record.stable_performer_id);
    assert.ok(Number.isInteger(person.public_work_count) && person.public_work_count >= 0, record.stable_performer_id);
    assert.equal(person.public_work_count, person.public_works.length, `${record.stable_performer_id}: public_work_count differs from public_works`);
  }
  for (const person of catalog.performers.filter((item) => !item.encyclopedia)) {
    assert.deepEqual({decision: person.index_decision, reason: person.index_reason}, performerIndexDecision(person.public_work_count));
  }
  const page = await readFile(new URL('../src/pages/actresses/[id].astro', import.meta.url), 'utf8');
  assert.match(page, /performer\.encyclopedia && encyclopediaPage && <PerformerEncyclopedia/u);
});
