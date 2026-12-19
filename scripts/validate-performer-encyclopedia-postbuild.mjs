import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {load} from 'cheerio';
import {loadPerformerCatalog} from '../src/lib/performer-catalog.mjs';
import {loadPerformerEncyclopedias} from '../src/lib/performer-encyclopedia.mjs';
import {sponsoredViolation} from '../src/lib/outbound-link-policy.mjs';

const root = resolve(import.meta.dirname, '..');
const sitemap = await readFile(resolve(root, 'dist/sitemap-0.xml'), 'utf8');
const records = await loadPerformerEncyclopedias();
const {performers} = await loadPerformerCatalog();
const directory = load(await readFile(resolve(root, 'dist/actresses/index.html'), 'utf8'));
const directoryNames = new Map(directory('a[data-performer-id]').map((_, node) => [[
  directory(node).attr('data-performer-id'), directory(node).children('strong').text().trim(),
]]).get());
for (const performer of performers) {
  const {href, stable_performer_id, primary_display_name, encyclopedia} = performer;
  const $ = load(await readFile(resolve(root, `dist${href}index.html`), 'utf8'));
  const schemas = JSON.parse($('script[type="application/ld+json"]').first().html());
  const expectedH1 = encyclopedia?.identity.frozen_page_name ?? primary_display_name;
  const names = {
    H1: [$('h1').first().text().trim(), expectedH1],
    Person: [schemas.find((item) => item['@type'] === 'Person')?.name, primary_display_name],
    BreadcrumbList: [schemas.find((item) => item['@type'] === 'BreadcrumbList')?.itemListElement.at(-1)?.name, primary_display_name],
    directory: [directoryNames.get(stable_performer_id), primary_display_name],
  };
  for (const [field, [actual, expected]] of Object.entries(names)) {
    if (actual !== expected) throw new Error(`${href}: frozen performer name in ${field} must stay ${expected}; got ${actual}`);
  }
}
console.log(`${performers.length} frozen performer names passed H1, Person, BreadcrumbList and directory checks.`);
for (const record of records) {
  const route = `/actresses/${record.route_segment}/`;
  const html = await readFile(resolve(root, `dist${route}index.html`), 'utf8');
  const $ = load(html);
  if (Buffer.byteLength(html, 'utf8') >= 400 * 1024) throw new Error(`${route}: HTML exceeds 400KB`);
  if ($('meta[name="robots"]').attr('content')?.includes('noindex')) throw new Error(`${route}: must be indexable`);
  if ($('link[rel="canonical"]').attr('href') !== `https://jav.com.tw${route}`) throw new Error(`${route}: wrong canonical`);
  if (!sitemap.includes(route)) throw new Error(`${route}: absent from sitemap`);
  if (record.identity.aka && $('[data-aka]').first().text().trim() !== record.identity.aka) throw new Error(`${route}: visible aka missing`);
  const worksRoute = `${route}works/`;
  if (!$(`a[href="${worksRoute}"]`).length) throw new Error(`${route}: missing works link`);
  const schemas = JSON.parse($('script[type="application/ld+json"]').first().html());
  const person = schemas.find((item) => item['@type'] === 'Person');
  const faq = schemas.find((item) => item['@type'] === 'FAQPage');
  const visible = $('[data-alias]').map((_, node) => $(node).text()).get();
  if (JSON.stringify(person.alternateName ?? []) !== JSON.stringify(visible)) throw new Error(`${route}: alternateName differs from visible aliases`);
  if (faq?.mainEntity.length !== record.faq.length) throw new Error(`${route}: FAQ schema differs`);
  $('a[href]').each((_, node) => {
    const problem = sponsoredViolation({href: $(node).attr('href'), rel: $(node).attr('rel'), role: $(node).attr('data-link-role')});
    if (problem) throw new Error(`${route}: ${problem}`);
  });
  const worksHtml = await readFile(resolve(root, `dist${worksRoute}index.html`), 'utf8');
  const works = load(worksHtml);
  if (works('meta[name="robots"]').attr('content')?.includes('noindex')) throw new Error(`${worksRoute}: must be indexable`);
  if (works('link[rel="canonical"]').attr('href') !== `https://jav.com.tw${worksRoute}`) throw new Error(`${worksRoute}: wrong canonical`);
  if (!sitemap.includes(worksRoute)) throw new Error(`${worksRoute}: absent from sitemap`);
  works('a[href]').each((_, node) => {
    const problem = sponsoredViolation({href: works(node).attr('href'), rel: works(node).attr('rel'), role: works(node).attr('data-link-role')});
    if (problem) throw new Error(`${worksRoute}: ${problem}`);
  });
  for (const withheld of record.filmography.filter((work) => work.title_ja === null)) {
    if (!withheld.title_withheld_note) throw new Error(`${route}: ${withheld.code} has no review note`);
    for (const [pageRoute, page] of [[route, $], [worksRoute, works]]) {
      const item = page('[data-filmography] li').filter((_, node) => page(node).text().includes(withheld.code)).first();
      if (pageRoute === route && !item.length) continue;
      if (!item.length || item.find('[lang="ja"]').length !== 1 || item.find('[lang="ja"]').text() !== withheld.title_withheld_note) {
        throw new Error(`${pageRoute}: ${withheld.code} must show only the code and review note in place of its title`);
      }
    }
  }
  if (record.route_segment === 'cc18-tv-actor-24264') {
    const withheld = record.filmography.find((work) => work.code === 'SVDVD-899');
    if (!withheld || withheld.title_ja != null) throw new Error('SVDVD-899: expected withheld title in source');
    for (const [pageRoute, page] of [[route, $], [worksRoute, works]]) {
      const item = page('li').filter((_, node) => page(node).text().includes('SVDVD-899')).first();
      if (pageRoute === route && !item.length) continue;
      if (!item.length || !item.text().includes(withheld.title_withheld_note) || item.find('[lang="ja"]').text() !== withheld.title_withheld_note) {
        throw new Error(`${pageRoute}: SVDVD-899 must show only the code and review note`);
      }
    }
  }
}
console.log(`${records.length} performer encyclopedia pages and works directories passed postbuild validation.`);
