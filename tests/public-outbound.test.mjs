import assert from 'node:assert/strict';
import test from 'node:test';
import {CC18_PROMO_REL, cc18WorkPromoHref} from '../src/lib/cc18-promo-link.mjs';
import {sponsoredViolation} from '../src/lib/outbound-link-policy.mjs';
import {
  isExcludedWorkHref,
  isPlaybackOrInternalSourceUrl,
  isPublicDataUrl,
  officialPublicSources,
  publicWorkDataHref,
  remarkUnlinkExcludedWorks,
  remarkUnlinkPlaybackSources,
  sourceSiteDisplayName,
} from '../src/lib/public-outbound.mjs';

test('cc18 player and homepage URLs are internal source links, not public data links', () => {
  assert.equal(isPlaybackOrInternalSourceUrl('https://cc18.tv/player.php?uuid=abc&cat=19'), true);
  assert.equal(isPlaybackOrInternalSourceUrl('https://cc18.tv/'), true);
  assert.equal(isPublicDataUrl('https://cc18.tv/player.php?uuid=abc&cat=19'), false);
  assert.equal(sourceSiteDisplayName('cc18.tv'), 'CC18');
});

test('designated template links keep the CC18 player URL and sponsored relation', () => {
  const href = 'https://cc18.tv/player.php?uuid=abc&cat=19';
  assert.equal(cc18WorkPromoHref(href), href);
  assert.equal(CC18_PROMO_REL, 'sponsored noopener noreferrer');
  assert.ok(!sponsoredViolation({href, rel: CC18_PROMO_REL}));
  for (const missing of [undefined, null, '', 'https://cc18.tv.example.com/player.php', 'javascript:alert(1)']) {
    assert.equal(cc18WorkPromoHref(missing), 'https://cc18.tv/');
  }
});

test('FANZA product and official studio work pages are public data URLs', () => {
  assert.equal(isPublicDataUrl('https://api.video.dmm.co.jp/graphql'), false);
  assert.equal(isPublicDataUrl('https://video.dmm.co.jp/av/content/?id=h_1472cnstv00044'), true);
  assert.equal(isPublicDataUrl('https://video.dmm.co.jp/amateur/content/?id=dam067'), true);
  assert.equal(isPublicDataUrl('https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=1fns233/'), false);
  assert.equal(isPublicDataUrl('https://faleno.jp/top/works/fns233/'), true);
  assert.equal(isPublicDataUrl('https://s1s1s1.com/works/detail/SNOS366'), true);
  assert.equal(isPublicDataUrl('https://www.dmm.co.jp/mono/dvd/-/list/=/article=recommend/'), false);
});


test('verified modern FANZA product pages stay clickable; 查無候選 stay records', () => {
  const verified = {
    fetch_status: 'read',
    sources: [
      {label: 'FANZA 商品頁', url: 'https://video.dmm.co.jp/amateur/content/?id=dam067'},
      {label: 'FANZA 商品頁（公開 GraphQL api.video.dmm.co.jp，台灣 IP 讀取）', url: 'https://video.dmm.co.jp/av/content/?id=h_1472cnstv00044'},
    ],
  };
  assert.deepEqual(officialPublicSources(verified).map(({url}) => url), verified.sources.map(({url}) => url));

  const missing = {
    fetch_status: 'unreadable',
    sources: [
      {label: 'FANZA 公開前端 API（查無）', url: 'https://api.video.dmm.co.jp/graphql'},
      {label: 'FANZA 商品頁候選（查無：orecs00725）', url: 'https://video.dmm.co.jp/av/content/?id=orecs00725'},
    ],
  };
  assert.equal(isPublicDataUrl(missing.sources[1].url), true);
  assert.deepEqual(officialPublicSources(missing), []);
});

test('unreadable and missing official candidates remain records, not public links', () => {
  const official = {
    fetch_status: 'unreadable',
    sources: [
      {label: 'FANZA 公開前端 API（查無）', url: 'https://api.video.dmm.co.jp/graphql'},
      {label: 'FANZA 商品頁候選（查無）', url: 'https://video.dmm.co.jp/av/content/?id=orecs00725'},
      {label: '商品頁候選（查無）', url: 'https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=orecs00725/'},
    ],
  };
  assert.deepEqual(officialPublicSources(official), []);
  assert.equal(publicWorkDataHref(official), null);
});

test('verified official and product data pages stay clickable', () => {
  const official = {fetch_status: 'read', sources: [
    {label: "DEEP'S 官方作品頁", url: 'https://deeps.net/item/detail.php?dvmm-457'},
    {label: 'FANZA 商品頁', url: 'https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=mmpb144/'},
  ]};
  assert.deepEqual(officialPublicSources(official).map(({url}) => url), [official.sources[0].url]);
});

test('publicWorkDataHref returns the first official data URL and ignores player URLs', () => {
  const href = publicWorkDataHref({
    sources: [
      {label: '溯源', url: 'https://cc18.tv/player.php?uuid=x&cat=19'},
      {label: 'faleno 官方作品頁', url: 'https://faleno.jp/top/works/fns233/', checked_at: '2026-11-29'},
    ],
  });
  assert.equal(href, 'https://faleno.jp/top/works/fns233/');
  assert.equal(publicWorkDataHref({sources: [{label: '來源', url: 'https://cc18.tv/player.php?uuid=x'}]}), null);
});

test('remark plugin turns playback links into plain text and keeps official links', () => {
  const tree = {
    type: 'root',
    children: [
      {type: 'paragraph', children: [
        {type: 'text', value: '見'},
        {type: 'link', url: 'https://cc18.tv/player.php?uuid=x&cat=19', children: [{type: 'text', value: '來源頁'}]},
        {type: 'text', value: '與'},
        {type: 'link', url: 'https://faleno.jp/top/works/fns233/', children: [{type: 'text', value: '官方頁'}]},
      ]},
    ],
  };
  remarkUnlinkPlaybackSources()(tree);
  const para = tree.children[0].children;
  assert.equal(para[1].type, 'text');
  assert.equal(para[1].value, '來源頁');
  assert.equal(para[3].type, 'link');
  assert.equal(para[3].url, 'https://faleno.jp/top/works/fns233/');
});


test('excluded work slugs unlink, public work slugs stay linked', () => {
  assert.equal(isExcludedWorkHref('/works/ipzz-924/'), true);
  assert.equal(isExcludedWorkHref('https://jav.com.tw/works/snos-372/'), true);
  assert.equal(isExcludedWorkHref('/works/fns-233/'), false);
  assert.equal(isExcludedWorkHref('https://jav.com.tw/works/fns-233/'), false);

  const tree = {
    type: 'root',
    children: [
      {type: 'paragraph', children: [
        {type: 'link', url: '/works/ipzz-924/', children: [{type: 'text', value: 'IPZZ-924'}]},
        {type: 'text', value: '與'},
        {type: 'link', url: '/works/fns-233/', children: [{type: 'text', value: 'FNS-233'}]},
        {type: 'text', value: '及'},
        {type: 'link', url: 'https://jav.com.tw/works/snos-372/', children: [{type: 'text', value: 'SNOS-372'}]},
      ]},
    ],
  };
  remarkUnlinkExcludedWorks()(tree);
  const para = tree.children[0].children;
  assert.equal(para[0].type, 'text');
  assert.equal(para[0].value, 'IPZZ-924');
  assert.equal(para[2].type, 'link');
  assert.equal(para[2].url, '/works/fns-233/');
  assert.equal(para[4].type, 'text');
  assert.equal(para[4].value, 'SNOS-372');
});

