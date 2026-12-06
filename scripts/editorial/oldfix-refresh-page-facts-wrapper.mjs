#!/usr/bin/env node
// CC18_OLDFIX_REFRESH_WRAPPER
// OldFix 不維護第二份刷新實作。這個檔只轉呼叫本輪 worktree 裡的 scripts/editorial/refresh-page-facts.mjs。
import {existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';

const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const worktree = arg('worktree');
if (!worktree) {
  console.error('refresh-page-facts wrapper requires --worktree=<repo worktree>');
  process.exit(2);
}
const script = join(worktree, 'scripts/editorial/refresh-page-facts.mjs');
if (!existsSync(script)) {
  console.error(`repo refresh script missing: ${script}`);
  process.exit(2);
}
const result = spawnSync(process.execPath, [script, ...process.argv.slice(2)], {stdio: 'inherit'});
process.exit(result.status ?? 1);
