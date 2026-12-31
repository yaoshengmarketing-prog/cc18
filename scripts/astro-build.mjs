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

try {
  const script = fileURLToPath(new URL('./localization/collect-pending-actress-names.mjs', import.meta.url));
  const pendingNames = spawnSync(process.execPath, [script], {encoding: 'utf8', env, timeout: 30_000});
  if (pendingNames.error) throw pendingNames.error;
  if (pendingNames.status !== 0) throw new Error(pendingNames.stderr.trim() || `exit ${pendingNames.status ?? pendingNames.signal}`);
  if (pendingNames.stdout) process.stdout.write(pendingNames.stdout);
} catch (error) {
  console.warn('Pending actress names could not be updated:', error instanceof Error ? error.message : error);
}

for (const command of ['check', 'build']) {
  const result = spawnSync(process.execPath, [cli, command], {stdio: 'inherit', env});
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const titles = spawnSync(process.execPath, [fileURLToPath(new URL('./seo/page-title-preflight.mjs', import.meta.url))], {stdio: 'inherit', env});
if (titles.status !== 0) process.exit(titles.status ?? 1);

const seo = spawnSync(process.execPath, [fileURLToPath(new URL('./postbuild-seo.mjs', import.meta.url))], {stdio: 'inherit', env});
if (seo.status !== 0) process.exit(seo.status ?? 1);
