import {isExcluded} from './exclusions.mjs';

// Public-facing outbound links must not point at playback or source-player
// pages (including cc18.tv/player.php). Internal source URLs stay in
// source-records and review frontmatter for editorial tracing, but the
// frontend only links official or product data pages. If none exist, the
// page shows the source site name with no href. Public work URLs on
// jav.com.tw stay as links. Editorial links to excluded work slugs are
// rendered as plain text so those works are not promoted in dist.

const PLAYBACK_HOSTS = new Set([
  'cc18.tv',
  'www.cc18.tv',
]);

const PUBLIC_DATA_HOSTS = new Set([
  'www.dmm.co.jp',
  'dmm.co.jp',
  'www.dmm.com',
  'al.dmm.co.jp',
  'www.fanza.tv',
  's1s1s1.com',
  'moodyz.com',
  'ideapocket.com',
  'attackers.net',
  'madonna-av.com',
  'oppai-av.com',
  'rookie-av.jp',
  'wanz-factory.com',
  'premium-beauty.com',
  'www.prestige-av.com',
  'prestige-av.com',
  'dasdas.jp',
  'dahlia-av.jp',
  'faleno.jp',
  'deeps.net',
  'hhh-av.com',
  'kawaiikawaii.jp',
  'www.naturalhigh.co.jp',
  'naturalhigh.co.jp',
  'bibian-av.com',
  'muku.tv',
  'www.av-e-body.com',
  'fitch-av.com',
  'honnaka.jp',
  'sod-select.com',
  'www.sod.co.jp',
  'sod.co.jp',
]);

export function parseHttpUrl(value) {
  try {
    const url = new URL(String(value ?? ''));
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    return url;
  } catch {
    return null;
  }
}

export function isPlaybackOrInternalSourceUrl(value) {
  const url = parseHttpUrl(value);
  if (!url) return false;
  const host = url.hostname.replace(/^www\./u, '');
  if (host === 'cc18.tv') return true;
  if (/player\.php/iu.test(url.pathname)) return true;
  return false;
}

export function isPublicDataUrl(value) {
  const url = parseHttpUrl(value);
  if (!url) return false;
  if (isPlaybackOrInternalSourceUrl(url.href)) return false;
  const host = url.hostname.toLowerCase();
  if (/dmm\.co\.jp$/u.test(host) || /dmm\.com$/u.test(host)) {
    if (/^api\.video\.dmm\.co\.jp$/u.test(host) || /\/graphql\b/iu.test(url.pathname)) return false;
    if (/recommend|list\/=\/article/iu.test(url.pathname)) return false;
    const pathAndQuery = `${url.pathname}${url.search}`;
    if (/[?&/]cid=/iu.test(pathAndQuery)) return true;
    // Modern FANZA storefront product pages use /av|amateur/content/?id=
    if (/^video\.dmm\.co\.jp$/u.test(host)
      && /\/(?:av|amateur)\/content\/?$/iu.test(url.pathname)
      && url.searchParams.get('id')) {
      return true;
    }
    return false;
  }
  if (!PUBLIC_DATA_HOSTS.has(host) && !PUBLIC_DATA_HOSTS.has(host.replace(/^www\./u, ''))) return false;
  return /\/(works|goods|item|video|all|top\/works|product)\b/iu.test(url.pathname);
}

export function sourceSiteDisplayName(sourceSite) {
  const site = String(sourceSite ?? '').trim().toLowerCase();
  if (!site || site === 'cc18.tv' || site === 'www.cc18.tv') return 'CC18';
  return site;
}

export function officialPublicSources(official, reviewOfficialSources = []) {
  const items = [
    ...(reviewOfficialSources ?? []).map((item) => ({...item, verified: true})),
    ...(official?.sources ?? []).map((item) => ({
      label: item.label,
      url: item.url,
      checkedAt: item.checked_at,
      verified: official?.fetch_status !== 'unreadable',
    })),
  ];
  return items.filter((item) => item.verified && !/查無|未能讀取|候選/iu.test(item.label ?? '') && isPublicDataUrl(item.url));
}

export function publicWorkDataHref(official, review = {}) {
  const fromOfficial = officialPublicSources(official, review.officialSources ?? review.data?.officialSources);
  if (fromOfficial[0]?.url) return fromOfficial[0].url;
  return null;
}

export function publicWorkDataLabel(official, review = {}) {
  const fromOfficial = officialPublicSources(official, review.officialSources ?? review.data?.officialSources);
  if (fromOfficial[0]?.label) return fromOfficial[0].label;
  return null;
}

export function remarkUnlinkPlaybackSources() {
  return (tree) => {
    const walk = (node, parent) => {
      if (!node || typeof node !== 'object') return;
      if (Array.isArray(node)) {
        node.forEach((child) => walk(child, parent));
        return;
      }
      if (node.type === 'link' && isPlaybackOrInternalSourceUrl(node.url) && parent && Array.isArray(parent.children)) {
        const text = (node.children ?? []).map((child) => child.value ?? '').join('') || '來源頁';
        const index = parent.children.indexOf(node);
        if (index >= 0) parent.children.splice(index, 1, {type: 'text', value: text});
        return;
      }
      for (const value of Object.values(node)) walk(value, node);
    };
    walk(tree, null);
  };
}

const WORK_HREF_PATTERN = /^\/works\/([a-z0-9]+(?:-[a-z0-9]+)+)\/?$/iu;

export function excludedWorkIdFromHref(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return null;
  let pathname = raw;
  if (/^https?:/iu.test(raw)) {
    const url = parseHttpUrl(raw);
    if (!url) return null;
    if (!/^(?:www\.)?jav\.com\.tw$/iu.test(url.hostname)) return null;
    pathname = url.pathname;
  }
  const match = pathname.match(WORK_HREF_PATTERN);
  return match ? match[1] : null;
}

export function isExcludedWorkHref(value) {
  const id = excludedWorkIdFromHref(value);
  return Boolean(id && isExcluded(id));
}

export function remarkUnlinkExcludedWorks() {
  return (tree) => {
    const walk = (node, parent) => {
      if (!node || typeof node !== 'object') return;
      if (Array.isArray(node)) {
        node.forEach((child) => walk(child, parent));
        return;
      }
      if (node.type === 'link' && isExcludedWorkHref(node.url) && parent && Array.isArray(parent.children)) {
        const text = (node.children ?? []).map((child) => child.value ?? '').join('') || excludedWorkIdFromHref(node.url);
        const index = parent.children.indexOf(node);
        if (index >= 0) parent.children.splice(index, 1, {type: 'text', value: text});
        return;
      }
      for (const value of Object.values(node)) walk(value, node);
    };
    walk(tree, null);
  };
}
