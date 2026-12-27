import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';

const source = await readFile(new URL('../scripts/editorial/local-codex-bootstrap.mjs', import.meta.url), 'utf8');
const block = source.match(/\/\/ <package-manager-resolver>([\s\S]*?)\/\/ <\/package-manager-resolver>/u)[1];
const module = `import path from 'node:path';\nimport {existsSync} from 'node:fs';\n${block}\nexport {resolvePackageManager, packageManagerInstallArgs};`;
const {resolvePackageManager, packageManagerInstallArgs} = await import(`data:text/javascript;base64,${Buffer.from(module).toString('base64')}`);

const win = {execPath: 'C:\\Program Files\\nodejs\\node.exe', platform: 'win32', pathApi: path.win32};
const env = {Path: 'C:\\Program Files\\nodejs;C:\\Windows\\System32', APPDATA: 'C:\\Users\\U\\AppData\\Roaming'};
const only = (...paths) => (file) => paths.some((candidate) => file === candidate);

test('prefers the bundled pnpm beside node', () => {
  const m = resolvePackageManager({...win, env, exists: only('C:\\Program Files\\node_modules\\pnpm\\bin\\pnpm.mjs')});
  assert.equal(m.source, 'bundled_pnpm');
});

test('falls back to the user global pnpm under %APPDATA%\\npm', () => {
  const m = resolvePackageManager({...win, env, exists: only('C:\\Users\\U\\AppData\\Roaming\\npm\\node_modules\\pnpm\\bin\\pnpm.mjs')});
  assert.equal(m.source, 'path_pnpm');
  assert.deepEqual(packageManagerInstallArgs(m, 'X').slice(1, 4), ['dlx', 'npm@11.6.2', 'ci']);
});

test('falls back to npm bundled with node and pins npm@11.6.2', () => {
  const m = resolvePackageManager({...win, env, exists: only('C:\\Program Files\\nodejs\\node_modules\\npm\\bin\\npm-cli.js')});
  assert.equal(m.source, 'bundled_npm');
  assert.deepEqual(packageManagerInstallArgs(m, 'X').slice(1), ['exec', '--yes', '--package=npm@11.6.2', '--', 'npm', 'ci', '--prefix', 'X', '--no-audit', '--no-fund']);
});

test('returns null when nothing is available', () => {
  assert.equal(resolvePackageManager({...win, env, exists: () => false}), null);
});

const cacheBlock = source.match(/\/\/ <dependency-cache>([\s\S]*?)\/\/ <\/dependency-cache>/u)[1];
const cacheModule = `import {existsSync, lstatSync, readFileSync, renameSync, statSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
${cacheBlock}
export {dependencyCacheProblem, publishDependencyCache};`;
const {dependencyCacheProblem, publishDependencyCache} = await import(`data:text/javascript;base64,${Buffer.from(cacheModule).toString('base64')}`);

test('detects incomplete dependencies and replaces only the owned, unhealthy cache', async (t) => {
  const parent = await mkdtemp(path.join(tmpdir(), 'cc18-cache-test-'));
  t.after(() => rm(parent, {recursive: true, force: true}));
  const live = path.join(parent, 'live');
  const staged = path.join(parent, 'staged');
  const retired = path.join(parent, 'retired');
  const expected = {vite: '8.2.2', cheerio: '1.2.0'};
  const lockHash = 'test-lock';
  async function put(root, file, contents) {
    const target = path.join(root, file);
    await mkdir(path.dirname(target), {recursive: true});
    await writeFile(target, contents);
  }
  async function fixture(root) {
    await put(root, '.cc18-owner.json', JSON.stringify({lock_sha256: lockHash}));
    for (const [name, version] of Object.entries(expected)) {
      await put(root, `node_modules/${name}/package.json`, JSON.stringify({version, main: 'index.js'}));
    }
    await put(root, 'node_modules/cheerio/index.js', '');
    await put(root, 'node_modules/miniflare/index.js', '');
    await put(root, 'node_modules/workerd/index.js', 'exports.default = process.execPath;');
    await put(root, 'node_modules/vite/dist/client/client.mjs', 'export {};');
  }

  assert.equal(dependencyCacheProblem(live, lockHash, expected), 'cache missing');
  await fixture(live);
  await fixture(staged);
  assert.equal(dependencyCacheProblem(live, lockHash, expected), null);
  assert.throws(() => publishDependencyCache(staged, live, retired, 'foreign-lock', expected), /ownership mismatch/);

  await put(live, 'node_modules/workerd/index.js', 'exports.default = "./missing-workerd";');
  assert.match(dependencyCacheProblem(live, lockHash, expected), /runtime probe failed.*\bENOENT\b/su);
  await rm(path.join(live, 'node_modules/cheerio/index.js'));
  assert.match(dependencyCacheProblem(live, lockHash, expected), /runtime probe failed.*cheerio/su);
  await rm(path.join(live, 'node_modules/vite/dist/client/client.mjs'));
  assert.match(dependencyCacheProblem(live, lockHash, expected), /client\.mjs: ENOENT/u);

  publishDependencyCache(staged, live, retired, lockHash, expected);
  assert.equal(dependencyCacheProblem(live, lockHash, expected), null);
  assert.match(dependencyCacheProblem(retired, lockHash, expected), /client\.mjs: ENOENT/u);
  await fixture(staged);
  publishDependencyCache(staged, live, retired, lockHash, expected);
  assert.equal(dependencyCacheProblem(staged, lockHash, expected), null);
});
