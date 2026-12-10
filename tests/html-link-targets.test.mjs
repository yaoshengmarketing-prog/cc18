import {test} from 'node:test';
import assert from 'node:assert/strict';
import {classifyHref, hasFragmentTarget, resolveLinkTarget} from '../scripts/seo/html-link-targets.mjs';
import {PUBLIC_SITE_ORIGIN as origin} from '../src/lib/site-origin.mjs';

test('classifies relative, fragment-only, external and malformed URLs offline', () => {
  const base = new URL('/works/example/', origin);
  assert.equal(classifyHref('#main', base).url.href, `${base.href}#main`);
  assert.equal(classifyHref('../../method/#sources', base).url.href, `${origin}/method/#sources`);
  assert.equal(classifyHref('//www.jav.com.tw/method/', base).type, 'internal');
  assert.equal(classifyHref('//example.org/path', base).type, 'external');
  assert.equal(classifyHref('mailto:contact@example.org', base).type, 'other');
  for (const href of ['https:/example.org', 'https://', 'https://[bad]', 'https://example.org/%xx']) {
    assert.equal(classifyHref(href, base).type, 'malformed', href);
  }
});

test('matches exact IDs, percent-encoded anchors and browser top or text directives', () => {
  const anchors = new Set(['資料', 'method', '%20']);
  for (const hash of ['#%E8%B3%87%E6%96%99', '#%20', '#TOP', '#:~:text=word', '#method:~:text=word']) {
    assert.equal(hasFragmentTarget(hash, anchors), true, hash);
  }
  for (const hash of ['#Method', '#missing', '#%FF']) {
    assert.equal(hasFragmentTarget(hash, anchors), false, hash);
  }
});

test('follows internal redirects, retains or replaces fragments and reports dead ends', () => {
  const redirects = new Map([
    ['/old', '/intermediate'], ['/intermediate', '/new/'], ['/replace', '/new/#source'],
    ['/loop', '/loop'], ['/offsite', 'https://example.org/'], ['/gone', '/missing/'],
  ]);
  const statusOf = ({pathname: path}) => redirects.has(path) ? {status: 301, path, target: redirects.get(path)}
    : {status: path === '/new/' ? 200 : 404, path};
  const resolve = (path) => resolveLinkTarget(new URL(path, origin), statusOf);
  assert.equal(resolve('/old#main').url.href, `${origin}/new/#main`);
  assert.equal(resolve('/replace#main').url.href, `${origin}/new/#source`);
  assert.equal(resolve('/loop').issue, 'redirectLoop');
  assert.equal(resolve('/offsite').externalTarget, 'https://example.org/');
  assert.equal(resolve('/gone').status, 404);
});
