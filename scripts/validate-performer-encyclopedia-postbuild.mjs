import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {load} from 'cheerio';
import {loadPerformerEncyclopedias} from '../src/lib/performer-encyclopedia.mjs';

const root = resolve(import.meta.dirname, '..');
const sitemap = await readFile(resolve(root, 'dist/sitemap-0.xml'), 'utf8');
for (const record of await loadPerformerEncyclopedias()) {
  const route = `/actresses/${record.route_segment}/`;
  const html = await readFile(resolve(root, `dist${route}index.html`), 'utf8');
  const $ = load(html);
  if ($('meta[name="robots"]').attr('content')?.includes('noindex')) throw new Error(`${route}: must be indexable`);
  if (!sitemap.includes(route)) throw new Error(`${route}: absent from sitemap`);
  const schemas = JSON.parse($('script[type="application/ld+json"]').first().html());
  const person = schemas.find((item) => item['@type'] === 'Person');
  const faq = schemas.find((item) => item['@type'] === 'FAQPage');
  const visible = $('[data-alias]').map((_, node) => $(node).text()).get();
  if (JSON.stringify(person.alternateName) !== JSON.stringify(visible)) throw new Error(`${route}: alternateName differs from visible aliases`);
  if (faq?.mainEntity.length !== record.faq.length) throw new Error(`${route}: FAQ schema differs`);
  $('a[href]').each((_, node) => {
    const href = $(node).attr('href');
    if (/^https?:\/\//u.test(href) && !$(node).attr('rel')?.split(/\s+/u).includes('sponsored')) {
      throw new Error(`${route}: external link without sponsored: ${href}`);
    }
  });
}
console.log('Five performer encyclopedia pages passed postbuild validation.');
