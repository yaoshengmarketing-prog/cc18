import {spawn, spawnSync} from 'node:child_process';
import {existsSync, lstatSync, readFileSync, renameSync, statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {copyFile, mkdir, mkdtemp, readFile, rename, rm, symlink, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path, {dirname, join, relative, resolve} from 'node:path';

// <package-manager-resolver>
// Order: bundled pnpm beside the running node (original layout) -> pnpm on PATH
// (including %APPDATA%\npm global installs) -> npm bundled with node. Each candidate is a
// JavaScript entry run with process.execPath, so Windows .cmd shims are never spawned.
function resolvePackageManager({execPath = process.execPath, env = process.env, platform = process.platform, exists = existsSync, pathApi = path} = {}) {
  const {dirname, join, resolve} = pathApi;
  const nodeDir = dirname(execPath);
  const bundled = resolve(nodeDir, '..', 'node_modules/pnpm/bin/pnpm.mjs');
  if (exists(bundled)) return {source: 'bundled_pnpm', entry: bundled, kind: 'pnpm'};
  const pathKey = Object.keys(env).find((key) => key.toUpperCase() === 'PATH') ?? 'PATH';
  const sep = platform === 'win32' ? ';' : pathApi.delimiter;
  const dirs = String(env[pathKey] ?? '').split(sep).filter(Boolean);
  if (platform === 'win32' && env.APPDATA) dirs.push(join(env.APPDATA, 'npm'));
  for (const dir of dirs) {
    for (const entry of [join(dir, 'node_modules', 'pnpm', 'bin', 'pnpm.mjs'), resolve(dir, '..', 'lib', 'node_modules', 'pnpm', 'bin', 'pnpm.mjs')]) {
      if (exists(entry)) return {source: 'path_pnpm', entry, kind: 'pnpm'};
    }
  }
  for (const entry of [join(nodeDir, 'node_modules', 'npm', 'bin', 'npm-cli.js'), resolve(nodeDir, '..', 'lib', 'node_modules', 'npm', 'bin', 'npm-cli.js')]) {
    if (exists(entry)) return {source: 'bundled_npm', entry, kind: 'npm'};
  }
  return null;
}
function packageManagerInstallArgs(manager, installRoot) {
  const ci = ['ci', '--prefix', installRoot, '--no-audit', '--no-fund'];
  return manager.kind === 'pnpm'
    ? [manager.entry, 'dlx', 'npm@11.6.2', ...ci]
    : [manager.entry, 'exec', '--yes', '--package=npm@11.6.2', '--', 'npm', ...ci];
}
// </package-manager-resolver>

const repositoryRoot = resolve(process.argv[2] ?? process.cwd());
const preflightOnly = process.argv.includes('--preflight');
const prepareDepsOnly = process.argv.includes('--prepare-deps');
const systemTemp = process.platform === 'win32' && process.env.LOCALAPPDATA
  ? join(process.env.LOCALAPPDATA, 'Temp') : tmpdir();

// <temp-tree-cleanup>
// 與 scripts/lib/remove-temp-tree.mjs 相同策略：占用就重試，再不行改名 .stale-*，不殺程序、不讓清理失敗中斷已完成的寫稿。
const TEMP_TREE_BUSY = new Set(['EBUSY', 'EPERM', 'ENOTEMPTY', 'EACCES']);
const removeTempTree = async (dir, {label = 'temp', delaysMs = [200, 400, 800, 1600, 3200]} = {}) => {
  if (!dir) throw new Error('removeTempTree: missing path');
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  let lastError;
  for (let attempt = 0; attempt <= delaysMs.length; attempt++) {
    try {
      await rm(dir, {recursive: true, force: true});
      return {ok: true, deferred: null};
    } catch (error) {
      if (error?.code === 'ENOENT') return {ok: true, deferred: null};
      lastError = error;
      if (!TEMP_TREE_BUSY.has(error?.code)) throw error;
      if (attempt < delaysMs.length) await sleep(delaysMs[attempt]);
    }
  }
  const stamp = new Date().toISOString().replaceAll(/[-:]/g, '').replace('T', '-').replace(/\.\d+Z$/, 'Z');
  const stale = `${String(dir).replace(/[/\\]+$/, '')}.stale-${stamp}`;
  try {
    await rename(dir, stale);
    console.log(JSON.stringify({event: 'temp_tree_cleanup_deferred', label, path: dir, stale, reason: lastError?.code}));
    return {ok: false, deferred: stale};
  } catch (error) {
    console.log(JSON.stringify({event: 'temp_tree_cleanup_left_in_place', label, path: dir, reason: lastError?.code, rename_error: error.message}));
    return {ok: false, deferred: null, error: lastError};
  }
};
// </temp-tree-cleanup>

// <dependency-cache>
function dependencyCacheProblem(root, lockHash, expected) {
  let checkedPath = root;
  const readJson = (file) => {
    checkedPath = file;
    return JSON.parse(readFileSync(file, 'utf8'));
  };
  try {
    if (!lstatSync(root).isDirectory()) throw new Error(`Editorial dependency cache is not a directory: ${root}`);
    const owner = readJson(join(root, '.cc18-owner.json'));
    if (owner?.lock_sha256 !== lockHash) throw new Error('Editorial dependency cache ownership mismatch');
    for (const [name, version] of Object.entries(expected)) {
      const installed = readJson(join(root, 'node_modules', name, 'package.json'));
      if (!version || installed?.version !== version) return `${name} differs from package-lock`;
    }
    checkedPath = join(root, 'node_modules/vite/dist/client/client.mjs');
    const client = statSync(checkedPath);
    if (!client.isFile() || !client.size) return 'Vite client.mjs is not a nonempty file';
  } catch (error) {
    if (error.code === 'ENOENT' && checkedPath === root) return 'cache missing';
    if (error.code === 'ENOENT' || error instanceof SyntaxError) return `${checkedPath}: ${error.code ?? 'invalid JSON'}`;
    throw error;
  }

  const probe = spawnSync(process.execPath, ['--input-type=module', '-e', `
    import {spawnSync} from 'node:child_process';
    import 'cheerio';
    import 'miniflare';
    import workerd from 'workerd';
    const result = spawnSync(workerd.default, ['--version'], {windowsHide: true, stdio: 'inherit', timeout: 10_000});
    if (result.error) throw result.error;
    process.exitCode = result.status ?? 1;
  `], {cwd: root, encoding: 'utf8', windowsHide: true, timeout: 20_000});
  if (probe.status === 0) return null;
  const detail = probe.error?.message || probe.stderr?.trim() || `exit ${probe.status}`;
  return `editorial runtime probe failed: ${detail.slice(0, 1500)}`;
}

function publishDependencyCache(installRoot, dependencyRoot, retiredRoot, lockHash, expected) {
  // Install and validate before touching the live cache. Recheck in case another bootstrap repaired it.
  const live = () => lstatSync(dependencyRoot, {throwIfNoEntry: false, bigint: true});
  const before = live();
  if (!dependencyCacheProblem(dependencyRoot, lockHash, expected)) return;
  const after = live();
  if (before?.ino !== after?.ino || before?.birthtimeNs !== after?.birthtimeNs) {
    const error = new Error('Editorial dependency cache changed during repair');
    error.code = 'EBUSY';
    throw error;
  }
  let retired = false;
  if (after) {
    renameSync(dependencyRoot, retiredRoot);
    retired = true;
  }
  try {
    renameSync(installRoot, dependencyRoot);
  } catch (error) {
    if (!dependencyCacheProblem(dependencyRoot, lockHash, expected)) return;
    if (retired && !existsSync(dependencyRoot)) renameSync(retiredRoot, dependencyRoot);
    throw error;
  }
}
// </dependency-cache>

const git = (args) => {
  const result = spawnSync('git', args, {cwd: repositoryRoot, encoding: 'utf8', windowsHide: true});
  if (result.status !== 0) throw new Error(result.stderr?.trim() || `git ${args.join(' ')} failed`);
  return result.stdout.trim();
};
git(['fetch', '--quiet', 'origin', 'main']);
const main = git(['rev-parse', 'origin/main']);
const parent = await mkdtemp(join(systemTemp, 'cc18-local-editorial-bootstrap-'));
const worktree = join(parent, 'repo');
let added = false;
try {
  git(['worktree', 'add', '--detach', worktree, main]);
  added = true;
  const lockBytes = await readFile(join(worktree, 'package-lock.json'));
  const lockHash = createHash('sha256').update(lockBytes).digest('hex');
  const lock = JSON.parse(lockBytes.toString('utf8'));
  const dependencyRoot = join(systemTemp, 'cc18-local-editorial-deps', lockHash);
  const expected = Object.fromEntries(['typescript', 'astro', 'wrangler', 'vite', 'cheerio'].map((name) =>
    [name, lock.packages?.[`node_modules/${name}`]?.version]));
  const problem = dependencyCacheProblem(dependencyRoot, lockHash, expected);
  if (problem) {
    if (preflightOnly) {
      console.log(JSON.stringify({event: 'local_codex_bootstrap_preflight', main_sha: main,
        worktree_clean: !git(['-C', worktree, 'status', '--porcelain', '--untracked-files=no']),
        dependencies_ready: false, lock_sha256: lockHash, reason: problem}));
      process.exitCode = 2;
    } else {
      console.log(JSON.stringify({event: 'local_codex_bootstrap_dependency_rebuild', lock_sha256: lockHash, reason: problem}));
      const installParent = await mkdtemp(join(systemTemp, 'cc18-local-editorial-deps-build-'));
      const installRoot = join(installParent, 'cache');
      try {
        await mkdir(installRoot);
        await copyFile(join(worktree, 'package.json'), join(installRoot, 'package.json'));
        await copyFile(join(worktree, 'package-lock.json'), join(installRoot, 'package-lock.json'));
        const manager = resolvePackageManager();
        if (!manager) throw new Error('Editorial dependency install: no pnpm (bundled or PATH) or bundled npm found');
        console.log(JSON.stringify({event: 'local_codex_bootstrap_package_manager', source: manager.source, kind: manager.kind, entry: manager.entry}));
        const code = await new Promise((resolveRun, rejectRun) => {
          const child = spawn(process.execPath,
            packageManagerInstallArgs(manager, installRoot),
            {cwd: installRoot, env: process.env, windowsHide: true, stdio: 'inherit'});
          child.once('error', rejectRun);
          child.once('close', resolveRun);
        });
        if (code !== 0) throw new Error(`Editorial dependency install exited with ${code}`);
        await mkdir(dirname(dependencyRoot), {recursive: true});
        await writeFile(join(installRoot, '.cc18-owner.json'), `${JSON.stringify({lock_sha256: lockHash})}\n`);
        const stagedProblem = dependencyCacheProblem(installRoot, lockHash, expected);
        if (stagedProblem) throw new Error(`Editorial dependency install is unusable: ${stagedProblem}`);
        const retiredRoot = join(installParent, 'retired');
        for (const delay of [250, 500, 1000, 2000, 4000, 0]) {
          try {
            publishDependencyCache(installRoot, dependencyRoot, retiredRoot, lockHash, expected);
            break;
          } catch (error) {
            if (!delay || !(TEMP_TREE_BUSY.has(error.code) || ['EEXIST', 'ENOENT'].includes(error.code))) throw error;
            await new Promise((resume) => setTimeout(resume, delay));
          }
        }
      } finally {
        const rel = relative(systemTemp, installParent);
        if (!rel || rel.startsWith('..')) throw new Error('Unsafe dependency install cleanup path');
        await removeTempTree(installParent, {label: 'cc18-local-editorial-deps-build'});
      }
    }
  }
  if (process.exitCode !== 2) await symlink(resolve(dependencyRoot, 'node_modules'), resolve(worktree, 'node_modules'),
    process.platform === 'win32' ? 'junction' : 'dir');
  if ((preflightOnly || prepareDepsOnly) && process.exitCode !== 2) {
    console.log(JSON.stringify({event: 'local_codex_bootstrap_preflight', main_sha: main,
      worktree_clean: !git(['-C', worktree, 'status', '--porcelain', '--untracked-files=no']),
      dependencies_ready: true, lock_sha256: lockHash, versions: expected}));
  } else if (process.exitCode !== 2) {
    const code = await new Promise((resolveRun, rejectRun) => {
      const child = spawn(process.execPath, [resolve(worktree, 'scripts/editorial/local-codex-run.mjs'), ...process.argv.slice(3)], {
        cwd: worktree, env: process.env, windowsHide: true, stdio: 'inherit',
      });
      child.once('error', rejectRun);
      child.once('close', resolveRun);
    });
    process.exitCode = code ?? 1;
  }
 } finally {
  if (added) {
    try { git(['worktree', 'remove', '--force', worktree]); }
    catch { /* 占用時改由下面重試／改名處理，並 prune 殘留工作樹登記 */ }
  }
  const rel = relative(systemTemp, parent);
  if (!rel || rel.startsWith('..')) throw new Error('Unsafe bootstrap cleanup path');
  await removeTempTree(parent, {label: 'cc18-local-editorial-bootstrap'});
  try { git(['worktree', 'prune']); } catch {}
}
