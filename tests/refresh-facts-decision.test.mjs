import test from 'node:test';
import assert from 'node:assert/strict';
import {factsAlignWithSiteWork, collectCatalogCodes} from '../src/lib/official-facts-match.mjs';
import {resolveRefreshWrite, isRefreshRejected, REFRESH_REJECTED_EXIT_CODE} from '../scripts/editorial/lib/refresh-facts-decision.mjs';

const source = {
  id: 'TEST-001',
  title: '正確作品標題',
  actress: ['正確女優'],
  source_relations: {performers: [{source_name: '正確女優'}]},
};

const verified = {
  schema_version: 1,
  id: 'TEST-001',
  checked_at: '2026-11-01',
  title_ja: '正確作品標題',
  performers_ja: ['正確女優'],
  dates: [{type: 'official_release', label: '官方發售日', value: '2026-01-01', source: 0}],
  runtimes: [{version: '配信版', minutes: 120, source: 0}],
  director: null,
  director_status: 'unlisted',
  series: null,
  series_status: 'unlisted',
  catalog_codes: [{version: 'FANZA 品番', code: 'test001'}],
  sources: [{label: '已驗證來源', url: 'https://example.com/test001', checked_at: '2026-11-01'}],
  pending: [],
  fetch_status: 'read',
};

const mismatched = {
  schema_version: 1,
  id: 'TEST-001',
  checked_at: '2026-12-02',
  title_ja: '完全不同的另一部作品',
  performers_ja: ['別人'],
  dates: [{type: 'official_release', label: '官方發售日', value: '2026-12-17', source: 0}],
  runtimes: [{version: '配信版', minutes: 90, source: 0}],
  director: null,
  director_status: 'pending',
  series: null,
  series_status: 'pending',
  catalog_codes: [{version: 'FANZA 品番', code: 'other999'}],
  sources: [{label: 'FANZA 商品頁', url: 'https://video.dmm.co.jp/av/content/?id=other999', checked_at: '2026-12-02'}],
  pending: [],
  fetch_status: 'read',
};

test('reproduces writing OTHER-999 under TEST-001 as the bug: alignment fails', () => {
  const align = factsAlignWithSiteWork('TEST-001', mismatched, source);
  assert.equal(align.ok, false);
  assert.match(align.reason, /catalog code mismatch|performers do not match|title does not match/u);
});

test('rejects a mismatched refresh, keeps previously verified facts, and is not usable', () => {
  const align = factsAlignWithSiteWork('TEST-001', mismatched, source);
  const decision = resolveRefreshWrite({incoming: mismatched, existing: verified, align});
  assert.equal(decision.write, false);
  assert.equal(decision.usable, false);
  assert.equal(decision.rejected, true);
  assert.equal(decision.facts, verified);
  assert.equal(decision.facts.catalog_codes[0].code, 'test001');
  assert.deepEqual(decision.facts.performers_ja, ['正確女優']);
});

test('rejects a mismatched refresh when no prior facts exist and writes nothing', () => {
  const align = factsAlignWithSiteWork('TEST-001', mismatched, source);
  const decision = resolveRefreshWrite({incoming: mismatched, existing: null, align});
  assert.equal(decision.write, false);
  assert.equal(decision.usable, false);
  assert.equal(decision.facts, null);
});

test('writes a matching refresh and marks it usable', () => {
  const incoming = {
    ...verified,
    checked_at: '2026-12-02',
    runtimes: [{version: '配信版', minutes: 121, source: 0}],
  };
  const align = factsAlignWithSiteWork('TEST-001', incoming, source);
  assert.equal(align.ok, true);
  const decision = resolveRefreshWrite({incoming, existing: verified, align});
  assert.equal(decision.write, true);
  assert.equal(decision.usable, true);
  assert.equal(decision.rejected, false);
  assert.equal(decision.facts.runtimes[0].minutes, 121);
});

test('callers can tell a rejected refresh from a usable one (exit code 3 + rejected brief)', () => {
  assert.equal(REFRESH_REJECTED_EXIT_CODE, 3);
  assert.equal(isRefreshRejected({id: 'TEST-001', usable: false, rejected: true, reason: 'catalog code mismatch'}), true);
  assert.equal(isRefreshRejected({id: 'TEST-001', usable: true}), false);
  assert.equal(isRefreshRejected({id: 'TEST-001', usable: false}), false);
  assert.equal(isRefreshRejected(null), false);
});
test('MGS product_detail URLs yield the work code, not the path word "product_detail"', () => {
  const facts = {sources: [{label: 'MGS動画 商品頁', url: 'https://www.mgstage.com/product/product_detail/ABF-399/', checked_at: '2026-12-03'}]};
  assert.deepEqual(collectCatalogCodes(facts), ['ABF-399']);
  const align = factsAlignWithSiteWork('ABF-399', {...facts, performers_ja: [], title_ja: null}, {id: 'ABF-399'});
  assert.notEqual(align.reason, 'official catalog code mismatch: product_detail');
});