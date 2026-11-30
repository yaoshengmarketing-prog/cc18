import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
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
