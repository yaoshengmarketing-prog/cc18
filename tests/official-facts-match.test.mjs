import assert from 'node:assert/strict';
import test from 'node:test';
import {
  catalogCodeMatchesWork,
  factsAlignWithSiteWork,
  namesMatch,
  titlesMatch,
} from '../src/lib/official-facts-match.mjs';

test('tight catalog matching rejects neighboring series prefixes', () => {
  assert.equal(catalogCodeMatchesWork('SW-1065', '1sw1065'), true);
  assert.equal(catalogCodeMatchesWork('ACZD-250', 'h_019aczd250'), true);
  assert.equal(catalogCodeMatchesWork('BANK-248', 'h_1495tkbank248ct'), true);
  assert.equal(catalogCodeMatchesWork('DFDM-078', '2dfdm078x'), true);
  assert.equal(catalogCodeMatchesWork('PRIAN-055', 'n_1544prian055btk'), true);
  assert.equal(catalogCodeMatchesWork('DAM-067', '1sdam067'), false);
  assert.equal(catalogCodeMatchesWork('RT-039', 'dvrt039'), false);
  assert.equal(catalogCodeMatchesWork('RT-042', 'dvrt042'), false);
  assert.equal(catalogCodeMatchesWork('AVK-018', '55davk018'), false);
});

test('zero-padded FANZA cids still tightly match the site work id', () => {
  assert.equal(catalogCodeMatchesWork('PPPE-453', 'pppe00453'), true);
  assert.equal(catalogCodeMatchesWork('DLDSS-528', '1dldss00528'), true);
  assert.equal(catalogCodeMatchesWork('SW-1065', '1sw01065'), true);
  assert.equal(catalogCodeMatchesWork('WAAA-706', 'waaa00706'), true);
  assert.equal(catalogCodeMatchesWork('SDNM-565', '1sdnm00565'), true);
  assert.equal(catalogCodeMatchesWork('CEAD-763', 'cead00763'), true);
  assert.equal(catalogCodeMatchesWork('MFCI-001', 'mfci001'), true);
  assert.equal(catalogCodeMatchesWork('THPA-16', 'thpa00016'), true);
  assert.equal(catalogCodeMatchesWork('PPPE-453', 'pppe4530'), false);
  assert.equal(catalogCodeMatchesWork('PPPE-453', 'pppe0004530'), false);
  assert.equal(catalogCodeMatchesWork('DAM-067', '1sdam067'), false);
  assert.equal(catalogCodeMatchesWork('RT-039', 'dvrt039'), false);
});


test('JA/ZH performer and title variants still count as a match', () => {
  assert.equal(namesMatch('十川亞里沙', '十川ありさ'), true);
  assert.equal(namesMatch('十川亞里沙', '十川亜里沙'), true);
  assert.equal(namesMatch('鈴之家鈴', '鈴の家りん'), true);
  assert.equal(namesMatch('本田桃', '本田もも'), true);
  assert.equal(namesMatch('赤城穂波', '桃醬'), false);
  assert.equal(titlesMatch('隣の巨乳お姉さんのニーハイ', '嘿，既然你這麼想看，我就讓你看看！膝上襪'), false);
});

const fanza = (id, {code, title, performers, url}) => ({
  id,
  title_ja: title,
  performers_ja: performers,
  catalog_codes: code ? [{version: 'DVD', code}] : [],
  sources: url ? [{label: 'FANZA 商品頁', url, checked_at: '2026-11-29'}] : [],
});

test('the four mismatched works from 2026-11-29 are rejected', () => {
  const cases = [
    {
      id: 'DAM-067',
      facts: fanza('DAM-067', {
        code: '1sdam067',
        title: 'おもちゃ屋さんで働きたくて応募してきた女の子',
        performers: [],
        url: 'https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=1sdam067/',
      }),
      source: {title: '獨家 桃醬', actress: []},
    },
    {
      id: 'RT-039',
      facts: fanza('RT-039', {
        code: 'dvrt039',
        title: '赤城穂波 息子の嫁',
        performers: ['赤城穂波'],
        url: 'https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=dvrt039/',
      }),
      source: {title: '獨家 嚴選經典集錦 vol.1', actress: []},
    },
    {
      id: 'RT-042',
      facts: fanza('RT-042', {
        code: 'dvrt042',
        title: 'キャビンアテンダント',
        performers: [],
        url: 'https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=dvrt042/',
      }),
      source: {title: '獨家 嚴選經典集錦 vol.4', actress: []},
    },
    {
      id: 'AVK-018',
      facts: fanza('AVK-018', {
        code: '55davk018',
        title: '18歳の女',
        performers: [],
        url: 'https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=55davk018/',
      }),
      source: {title: '獨家 性愛中毒的女與男', actress: []},
    },
  ];
  for (const item of cases) {
    const result = factsAlignWithSiteWork(item.id, item.facts, item.source);
    assert.equal(result.ok, false, `${item.id} should be rejected: ${result.reason}`);
    assert.match(result.reason, /catalog code mismatch/u);
  }
});

test('tight catalog plus JA/ZH performer match is accepted', () => {
  const facts = fanza('ACZD-250', {
    code: 'h_019aczd250',
    title: '十川ありさ',
    performers: ['十川ありさ'],
    url: 'https://www.dmm.co.jp/digital/videoa/-/detail/=/cid=h_019aczd250/',
  });
  const result = factsAlignWithSiteWork('ACZD-250', facts, {title: '其他中文標題', actress: ['十川亞里沙']});
  assert.equal(result.ok, true, result.reason);
});

test('cross-language titles with no performers still pass on a tight catalog match', () => {
  const facts = fanza('SW-1066', {
    code: '1sw1066',
    title: '隣のお姉さんのニーハイパンスト',
    performers: [],
    url: 'https://www.dmm.co.jp/digital/videoa/-/detail/=/cid=1sw1066/',
  });
  const result = factsAlignWithSiteWork('SW-1066', facts, {
    title: '嘿，既然你這麼想看，我就讓你看看！膝上襪內褲美尻！',
    actress: [],
  });
  assert.equal(result.ok, true, result.reason);
  assert.equal(result.reason, 'catalog-match-incomparable-title');
});

test('same-script title conflict with no performer overlap is rejected even if the catalog code is tight', () => {
  const facts = fanza('TEST-001', {
    code: 'test001',
    title: '赤城穂波の浮気',
    performers: ['赤城穂波'],
    url: 'https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=test001/',
  });
  const result = factsAlignWithSiteWork('TEST-001', facts, {title: 'プレミアム厳選クラシック集', actress: []});
  assert.equal(result.ok, false, result.reason);
  assert.match(result.reason, /title does not match/u);
});
