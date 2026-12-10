// Which external links must carry rel="sponsored".
//
// Only links that earn the site money or promote a destination are "paid":
// affiliate redirects, tracking links with an affiliate id, and the promotion
// destination (cc18.tv). Links that cite where a fact came from (agency page,
// studio page, official page, media article, public database) are data-source
// links and do not need sponsored. Decide by host list, affiliate parameters or
// the explicit data-link-role attribute; never by "every external link".
// A link on a paid host or with an affiliate parameter stays paid even if it is
// labelled as a source, so a label cannot be used to skip the check.

const PAID_HOSTS = [
  'cc18.tv', // 導流推廣目的站
  'al.dmm.co.jp', 'af.dmm.com', // DMM／FANZA 聯盟轉址
  'a8.net', 'px.a8.net', 'af.moshimo.com', 'h.accesstrade.net',
  'ck.jp.ap.valuecommerce.com', 'ad.jp.ap.valuecommerce.com',
  'track.affiliate-b.com', 't.afi-b.com',
];

const AFFILIATE_PARAMS = ['af_id', 'afid', 'aff_id', 'affiliate', 'affiliate_id', 'a8mat', 'a8ejpredirect', 'lurl'];

const PAID_ROLES = new Set(['affiliate', 'promo', 'promotion', 'paid', 'sponsored', 'advertisement']);
const SOURCE_ROLES = new Set(['source', 'agency', 'studio', 'official', 'media', 'database']);

const hostMatches = (host, entry) => host === entry || host.endsWith(`.${entry}`);

export function parseExternalUrl(href) {
  try {
    const value = String(href ?? '').trim();
    const url = new URL(value.startsWith('//') ? `https:${value}` : value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url : null;
  } catch {
    return null;
  }
}

export function classifyExternalLink({href, role = ''} = {}) {
  const url = parseExternalUrl(href);
  if (!url) return {external: false, paid: false, reason: 'not-external'};
  const host = url.hostname.toLowerCase().replace(/^www\./u, '');
  const normalizedRole = String(role ?? '').trim().toLowerCase();
  if (PAID_HOSTS.some((entry) => hostMatches(host, entry))) return {external: true, paid: true, reason: `paid-host:${host}`};
  const param = AFFILIATE_PARAMS.find((key) => url.searchParams.has(key));
  if (param) return {external: true, paid: true, reason: `affiliate-param:${param}`};
  if (PAID_ROLES.has(normalizedRole)) return {external: true, paid: true, reason: `paid-role:${normalizedRole}`};
  if (SOURCE_ROLES.has(normalizedRole)) return {external: true, paid: false, reason: `source-role:${normalizedRole}`};
  return {external: true, paid: false, reason: 'data-source'};
}

export const hasSponsoredRel = (rel) => String(rel ?? '').toLowerCase().split(/[\t\n\f\r ]+/u).includes('sponsored');

// Returns an error message when a paid link lacks rel="sponsored", otherwise null.
export function sponsoredViolation({href, rel, role} = {}) {
  const result = classifyExternalLink({href, role});
  if (!result.external || !result.paid || hasSponsoredRel(rel)) return null;
  return `paid link without sponsored (${result.reason}): ${href}`;
}
