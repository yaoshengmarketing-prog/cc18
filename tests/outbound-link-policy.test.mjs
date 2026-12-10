import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {classifyExternalLink, hasSponsoredRel, sponsoredViolation} from '../src/lib/outbound-link-policy.mjs';

const cases = JSON.parse(await readFile(new URL('./fixtures/publish-check/outbound-links.json', import.meta.url), 'utf8'));
for (const {name, violation, ...link} of cases) {
  test(`publish link fixture: ${name}`, () => {
    assert.equal(sponsoredViolation(link), violation ? `paid link without sponsored (${violation}): ${link.href}` : null);
  });
}

test('agency, studio, official, media and database source links are not paid links', () => {
  for (const href of [
    'https://www.t-powers.co.jp/talent/%e6%b3%a2%e5%a4%9a%e7%b5%90%e8%a1%a3/',
    'https://moodyz.com/works/detail/mida00785',
    'https://video.dmm.co.jp/av/content/?id=aarm00370',
    'https://ja.wikipedia.org/wiki/example',
    'https://news.tvbs.com.tw/entertainment/1',
    'https://x.com/example',
  ]) {
    const result = classifyExternalLink({href});
    assert.equal(result.external, true, href);
    assert.equal(result.paid, false, href);
    assert.equal(sponsoredViolation({href, rel: 'nofollow noopener'}), null, href);
    assert.equal(sponsoredViolation({href, rel: ''}), null, href);
  }
});

test('the agency source link that blocked the 12/7 publish passes without sponsored', () => {
  const href = 'https://www.t-powers.co.jp/talent/%e6%b3%a2%e5%a4%9a%e7%b5%90%e8%a1%a3/';
  assert.equal(sponsoredViolation({href, rel: 'nofollow noopener', role: 'agency'}), null);
});

test('real paid links without sponsored are blocked', () => {
  for (const href of [
    'https://cc18.tv/',
    'https://al.dmm.co.jp/?lurl=https%3A%2F%2Fvideo.dmm.co.jp%2F&af_id=site-001',
    'https://video.dmm.co.jp/av/content/?id=aarm00370&af_id=site-001',
    'https://px.a8.net/svt/ejp?a8mat=ABC123',
    'https://example.com/shop?affiliate=xyz',
  ]) {
    assert.equal(classifyExternalLink({href}).paid, true, href);
    assert.match(sponsoredViolation({href, rel: 'nofollow noopener'}) ?? '', /paid link without sponsored/, href);
  }
  assert.match(sponsoredViolation({href: 'https://example.com/go', rel: 'noopener', role: 'affiliate'}) ?? '', /paid-role:affiliate/);
});

test('paid links that carry sponsored pass', () => {
  assert.equal(sponsoredViolation({href: 'https://cc18.tv/', rel: 'noopener noreferrer sponsored'}), null);
  assert.equal(sponsoredViolation({href: 'https://px.a8.net/svt/ejp?a8mat=ABC123', rel: 'sponsored nofollow'}), null);
  assert.equal(hasSponsoredRel('noopener sponsored'), true);
  assert.equal(hasSponsoredRel('nofollow noopener'), false);
});

test('labelling a paid link as a source does not skip the check', () => {
  assert.match(sponsoredViolation({href: 'https://cc18.tv/', rel: 'noopener', role: 'source'}) ?? '', /paid-host:cc18\.tv/);
  assert.match(sponsoredViolation({href: 'https://example.com/?af_id=1', rel: '', role: 'official'}) ?? '', /affiliate-param:af_id/);
  assert.equal(classifyExternalLink({href: 'https://sub.cc18.tv/x'}).paid, true);
  assert.equal(classifyExternalLink({href: 'https://notcc18.tv/x'}).paid, false);
});

test('internal and malformed links are ignored', () => {
  assert.equal(classifyExternalLink({href: '/actresses/x/'}).external, false);
  assert.equal(classifyExternalLink({href: 'mailto:a@b.c'}).external, false);
  assert.equal(sponsoredViolation({href: '#top', rel: ''}), null);
});
