import {defineConfig} from 'astro/config';
import sitemap from '@astrojs/sitemap';
import {remarkLocalizeWorkNames} from './src/lib/remark-localize-work-names.mjs';
import {PUBLIC_SITE_ORIGIN} from './src/lib/site-origin.mjs';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {loadAggregateCatalog} from './src/lib/aggregate-catalog.mjs';
import {isExcluded} from './src/lib/exclusions.mjs';
import {remarkUnlinkExcludedWorks, remarkUnlinkPlaybackSources} from './src/lib/public-outbound.mjs';
import {buildWorkLastmodMap} from './src/lib/work-lastmod.mjs';
import {loadPerformerCatalog} from './src/lib/performer-catalog.mjs';

// The content store otherwise reuses rendered Markdown when only actor data changes.
const {source_revision: performerProjectionRevision} = JSON.parse(readFileSync(resolve('data/search-index-v1.json'), 'utf8'));
const registry = JSON.parse(readFileSync(resolve('data/movie-registry.json'), 'utf8'));
const workLastmod = buildWorkLastmodMap({records: registry.records, isExcluded});
const aggregateCatalog = await loadAggregateCatalog();
const thinAggregatePaths = new Set(Object.values(aggregateCatalog)
  .filter(Array.isArray)
  .flat()
  .filter((group) => group.index_decision === 'NOINDEX_THIN')
  .map((group) => group.href));
const performerCatalog = await loadPerformerCatalog();
const thinPerformerPaths = new Set(performerCatalog.performers
  .filter((performer) => performer.index_decision !== 'INDEX_READY')
  .map((performer) => performer.href));

export default defineConfig({
  // Deployment URLs identify releases; public canonical and sitemap URLs stay
  // on the production hostname in every build environment.
  site: PUBLIC_SITE_ORIGIN,
  output: 'static',
  // Local validation can reuse an existing output directory when the sandbox
  // disallows Astro's recursive cleanup; production builds retain the default.
  ...(process.env.CC18_VALIDATE_REUSE_DIST === '1' ? {
    cacheDir: './.astro/cache',
    vite: {cacheDir: './.astro/vite-cache', build: {emptyOutDir: false}},
  } : {}),
  integrations: [sitemap({filter: (url) => !thinAggregatePaths.has(new URL(url).pathname) && !thinPerformerPaths.has(new URL(url).pathname) && !isExcluded(/^\/works\/([^/]+)/u.exec(new URL(url).pathname)?.[1]), serialize(item) {
    const lastmod = workLastmod.get(new URL(item.url).pathname);
    return lastmod ? {...item, lastmod} : item;
  }})],
  build: {format: 'directory'},
  markdown: {remarkPlugins: [remarkUnlinkPlaybackSources, remarkUnlinkExcludedWorks, [remarkLocalizeWorkNames, {revision: performerProjectionRevision}]]},
});
