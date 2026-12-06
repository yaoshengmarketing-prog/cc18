// Fail fast when this worktree's node_modules does not match package-lock.json.
import {readFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

export function compareInstall({root = process.cwd(), packages = null} = {}) {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8'));
  const names = packages ?? [...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.devDependencies ?? {})];
  const mismatches = [];
  for (const name of names) {
    const locked = lock.packages?.[`node_modules/${name}`]?.version;
    if (!locked) continue;
    let installed = null;
    try {
      installed = JSON.parse(readFileSync(join(root, 'node_modules', name, 'package.json'), 'utf8')).version;
    } catch {
      installed = null;
    }
    if (installed !== locked) mismatches.push({name, locked, installed});
  }
  return mismatches;
}

export function assertLockfileInstall(root = process.cwd()) {
  const mismatches = compareInstall({root: resolve(root)});
  if (!mismatches.length) return {ok: true, mismatches};
  const lines = mismatches.map((item) => `${item.name}：lock 是 ${item.locked}，安裝到的是 ${item.installed ?? '沒有'}`);
  const error = new Error(`這個目錄的 node_modules 與 package-lock.json 不符。請在此 worktree 執行 npm ci，不要借用其他專案或過期目錄的 node_modules。\n${lines.join('\n')}`);
  error.mismatches = mismatches;
  throw error;
}

const isMain = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;
if (isMain) {
  try {
    assertLockfileInstall(process.argv.find((item) => item.startsWith('--root='))?.slice(7) ?? process.cwd());
    console.log('node_modules 與 package-lock.json 一致');
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
