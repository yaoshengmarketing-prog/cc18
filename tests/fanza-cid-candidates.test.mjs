import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {fanzaCids, isKnownDifferentFanzaProduct} from '../scripts/editorial/lib/fanza-cid-candidates.mjs';
import {catalogCodeMatchesWork, factsAlignWithSiteWork} from '../src/lib/official-facts-match.mjs';

test('label-specific FANZA vendors are tried before common vendors in the original order', () => {
  assert.deepEqual(fanzaCids('REBD-1069'), [
    'h_346rebd1069', 'h_346rebd01069',
    'rebd1069', 'rebd01069',
    '1rebd1069', '1rebd01069',
    '118rebd1069', '118rebd01069',
    'h_118rebd1069', 'h_118rebd01069',
    'h_019rebd1069', 'h_019rebd01069',
    'h_047rebd1069', 'h_047rebd01069',
    'h_113rebd1069', 'h_113rebd01069',
    'h_173rebd1069', 'h_173rebd01069',
  ]);
  for (const [id, short, padded] of [
    ['INSTV-742', 'h_1472instv742', 'h_1472instv00742'],
    ['ORECS-748', 'h_1732orecs748', 'h_1732orecs00748'],
    ['ECB-172', '2ecb172', '2ecb00172'],
    ['GNS-163', 'h_1596gns163', 'h_1596gns00163'],
    ['QBD-104', '24qbd104', '24qbd00104'],
    ['SMRA-005', '2smra005', '2smra00005'],
    ['TOTK-025', 'h_1133totk025', 'h_1133totk00025'],
  ]) {
    assert.deepEqual(fanzaCids(id).slice(0, 2), [short, padded]);
    assert.equal(catalogCodeMatchesWork(id, padded), true);
  }
  assert.equal(catalogCodeMatchesWork('REBD-1069', 'h_346rebd01069'), true);
});

test('requests stay bounded by the vendors observed for each label', () => {
  assert.equal(fanzaCids('ZZTEST-001').length, 16);
  assert.equal(fanzaCids('REBD-01069').length, 9);
  const doks = fanzaCids('DOKS-001');
  assert.equal(doks.length, 20);
  assert.deepEqual(doks.slice(0, 4), ['36doks001', '36doks00001', 'h_139doks001', 'h_139doks00001']);
});

test('known GIGA collisions are excluded from queries and rejected as returned products', () => {
  for (const [id, short, padded, title] of [
    ['TKG-003', 'h_173tkg003', 'h_173tkg00003', '着ぐるみ 3'],
    ['TKG-004', 'h_173tkg004', 'h_173tkg00004', '着ぐるみ4'],
  ]) {
    const candidates = fanzaCids(id);
    for (const cid of [short, padded]) {
      assert.equal(candidates.includes(cid), false);
      assert.equal(isKnownDifferentFanzaProduct(id, cid), true);
    }
    assert.ok(candidates.includes(padded.slice('h_173'.length)));
    assert.equal(catalogCodeMatchesWork(id, padded), false);
    assert.equal(factsAlignWithSiteWork(id, {
      title_ja: title,
      catalog_codes: [{code: padded}],
    }).ok, false);
  }
  assert.equal(isKnownDifferentFanzaProduct('TKG-005', 'h_173tkg00005'), false);
});

test('editorial refresh and canary use the shared candidates and check returned IDs before accepting them', () => {
  const shared = new URL('../scripts/editorial/lib/fanza-cid-candidates.mjs', import.meta.url);
  for (const path of ['scripts/editorial/refresh-page-facts.mjs', 'scripts/canary/ensure-official-facts.mjs']) {
    const script = new URL(`../${path}`, import.meta.url);
    const source = readFileSync(script, 'utf8');
    const imported = source.match(/import \{fanzaCids, isKnownDifferentFanzaProduct\} from '([^']+)'/u);
    assert.ok(imported, path);
    assert.equal(new URL(imported[1], script).href, shared.href);
    assert.match(source, /for \(const cid of fanzaCids\(id\)\)/u);
    assert.match(source, /if \(item && !isKnownDifferentFanzaProduct\(id, item\.id\) && catalogCodeMatchesWork\(id, item\.id\)\)/u);
  }
});
