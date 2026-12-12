import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {assertLockfileInstall} from './ops/assert-lockfile-install.mjs';

assertLockfileInstall(fileURLToPath(new URL('..', import.meta.url)));
const cli = fileURLToPath(new URL('../node_modules/astro/bin/astro.mjs', import.meta.url));
const env = {...process.env, ASTRO_TELEMETRY_DISABLED: '1'};

const exclusions = spawnSync(process.execPath, [fileURLToPath(new URL('./generate-exclusions.mjs', import.meta.url))], {stdio: 'inherit', env});
if (exclusions.status !== 0) process.exit(exclusions.status ?? 1);

const searchIndex = spawnSync(process.execPath, [fileURLToPath(new URL('./build-search-index.mjs', import.meta.url)), '--write'], {stdio: 'inherit', env});
if (searchIndex.status !== 0) process.exit(searchIndex.status ?? 1);

for (const command of ['check', 'build']) {
  const result = spawnSync(process.execPath, [cli, command], {stdio: 'inherit', env});
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const titles = spawnSync(process.execPath, [fileURLToPath(new URL('./seo/page-title-preflight.mjs', import.meta.url))], {stdio: 'inherit', env});
if (titles.status !== 0) process.exit(titles.status ?? 1);

const seo = spawnSync(process.execPath, [fileURLToPath(new URL('./postbuild-seo.mjs', import.meta.url))], {stdio: 'inherit', env});
if (seo.status !== 0) process.exit(seo.status ?? 1);
