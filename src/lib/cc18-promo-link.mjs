export const CC18_HOME = 'https://cc18.tv/';
export const CC18_PROMO_REL = 'sponsored noopener noreferrer';

export function cc18WorkPromoHref(sourceUrl) {
  if (!sourceUrl) return CC18_HOME;
  const url = URL.parse(sourceUrl);
  return url?.origin === 'https://cc18.tv' && !url.username && !url.password ? sourceUrl : CC18_HOME;
}
