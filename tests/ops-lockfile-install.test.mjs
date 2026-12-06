import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {assertLockfileInstall, compareInstall} from '../scripts/ops/assert-lockfile-install.mjs';

test('the current worktree matches package-lock.json', () => {
  assert.deepEqual(compareInstall({root: process.cwd(), packages: ['astro', 'typescript', '@astrojs/check']}), []);
  assert.equal(assertLockfileInstall(process.cwd()).ok, true);
});

test('a tree whose installed astro does not match the lock is rejected', () => {
  const root = mkdtempSync(join(tmpdir(), 'lock-assert-'));
  writeFileSync(join(root, 'package.json'), JSON.stringify({dependencies: {astro: 'latest'}}));
  writeFileSync(join(root, 'package-lock.json'), JSON.stringify({packages: {'node_modules/astro': {version: '7.2.6'}}}));
  mkdirSync(join(root, 'node_modules/astro'), {recursive: true});
  writeFileSync(join(root, 'node_modules/astro/package.json'), JSON.stringify({name: 'astro', version: '7.4.4'}));
  const mismatches = compareInstall({root, packages: ['astro']});
  assert.deepEqual(mismatches, [{name: 'astro', locked: '7.2.6', installed: '7.4.4'}]);
  assert.throws(() => assertLockfileInstall(root), /npm ci/);
});
