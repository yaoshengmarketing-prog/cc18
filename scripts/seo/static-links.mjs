import {PUBLIC_SITE_ORIGIN as origin} from '../../src/lib/site-origin.mjs';

const siteHosts = new Set([new URL(origin).hostname, 'www.jav.com.tw', 'cc18.pages.dev']);
export const isInternalWebUrl = (url) => ['http:', 'https:'].includes(url.protocol) && siteHosts.has(url.hostname);

export function internalUrl(href, source) {
  const raw = href.trim();
  if (!raw || raw.startsWith('#')) return null;
  const url = URL.parse(raw, new URL(source, origin));
  return url && isInternalWebUrl(url) ? url : null;
}

export const decodePath = (path) => {
  try { return decodeURI(path); } catch { return path; }
};

export function readRedirects(text) {
  return text.split(/\r?\n/u).flatMap((line) => {
    const [from, to, status] = line.trim().split(/\s+/u);
    if (!from?.startsWith('/') || !to || !/^30[1278]$/u.test(status ?? '301')) return [];
    const parts = from.split(/(:\w+|\*)/u);
    const names = parts.filter((part, i) => i % 2).map((part) => part === '*' ? ':splat' : part);
    const pattern = new RegExp('^' + parts.map((part, i) => i % 2 ? (part === '*' ? '(.*)' : '([^/]+)') : part.replace(/[.*+?^$${}()|[\]\\]/gu, '\\$&')).join('') + '$', 'u');
    return [{pattern, to, names, status: Number(status ?? '301')}];
  });
}

export function matchRedirect(redirects, path) {
  for (const {pattern, to, names, status} of redirects) {
    const match = pattern.exec(path);
    if (match) {
      const target = names.reduce((href, name, index) => href.replace(name, () => match[index + 1]), to);
      return {status, path, target};
    }
  }
  return null;
}
