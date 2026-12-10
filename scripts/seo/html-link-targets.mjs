import {isInternalWebUrl} from './static-links.mjs';

export function classifyHref(href, base) {
  const raw = href.trim();
  const url = URL.parse(raw, base);
  // Broken URL syntax often still parses as a relative path or a repaired HTTP URL.
  const malformed = !url || /[\u0000-\u001f\u007f]|%(?![\da-f]{2})/iu.test(raw)
    || (/^(?:https?:|\/\/)/iu.test(raw) && !/^(?:https?:)?\/\/[^/\\\s?#]/iu.test(raw));
  if (malformed) return {type: 'malformed', url};
  if (isInternalWebUrl(url)) return {type: 'internal', url};
  if (url.protocol === 'http:' || url.protocol === 'https:') return {type: 'external', url};
  return {type: 'other', url};
}

export function hasFragmentTarget(hash, anchors) {
  // A text directive can follow an element ID, or stand on its own.
  const fragment = hash.slice(1).split(':~:', 1)[0];
  if (!fragment || anchors.has(fragment)) return true;
  try {
    const decoded = decodeURIComponent(fragment);
    return anchors.has(decoded) || /^top$/iu.test(decoded);
  } catch {
    return false;
  }
}

export function resolveLinkTarget(url, statusOf) {
  const seen = new Set();
  let result = statusOf(url);
  while (result.status >= 300 && result.status < 400) {
    seen.add(url.href);
    const target = URL.parse(result.target ?? '', url);
    if (!result.target || !target) return {...result, issue: 'invalidRedirectTarget'};
    if (!result.target.includes('#')) target.hash = url.hash;
    if (!isInternalWebUrl(target)) return {status: result.status, externalTarget: target.href};
    if (seen.has(target.href)) return {...result, issue: 'redirectLoop'};
    url = target;
    result = statusOf(url);
  }
  return {...result, url};
}
