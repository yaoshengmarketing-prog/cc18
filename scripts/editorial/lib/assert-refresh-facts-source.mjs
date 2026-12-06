import {readFileSync, existsSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

export const WRAPPER_MARK = 'CC18_OLDFIX_REFRESH_WRAPPER';
export const WRAPPER_RELATIVE = 'scripts/editorial/oldfix-refresh-page-facts-wrapper.mjs';
export const REPO_REFRESH_RELATIVE = 'scripts/editorial/refresh-page-facts.mjs';
export const COPY_NAME = 'refresh-page-facts.mjs';

const normalize = (text) => String(text).replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');

export function assertOldfixRefreshSource({root, worktree}) {
  const repoScript = join(worktree, REPO_REFRESH_RELATIVE);
  const copyPath = join(root, COPY_NAME);
  const wrapperTemplate = join(worktree, WRAPPER_RELATIVE);

  if (!existsSync(repoScript)) {
    return {ok: false, code: 'repo_refresh_script_missing', message: `找不到 repo 版刷新程式：${repoScript}`};
  }
  const repoSrc = readFileSync(repoScript, 'utf8');
  if (!repoSrc.includes('createOrReadOfficialFacts') || !repoSrc.includes('retain-official-facts')) {
    return {ok: false, code: 'repo_refresh_script_missing_retain_guard', message: `repo 版 ${REPO_REFRESH_RELATIVE} 缺少不覆蓋 official-facts 的保護`};
  }

  if (!existsSync(copyPath)) {
    return {ok: false, code: 'oldfix_wrapper_missing', message: `找不到 OldFix 包裝檔：${copyPath}`};
  }
  const copySrc = normalize(readFileSync(copyPath, 'utf8'));

  if (existsSync(wrapperTemplate)) {
    const expected = normalize(readFileSync(wrapperTemplate, 'utf8'));
    if (copySrc !== expected) {
      return {ok: false, code: 'oldfix_wrapper_diverged', message: `OldFix 的 ${COPY_NAME} 與 repo 包裝檔 ${WRAPPER_RELATIVE} 不一致，已停止以免再跑分岔副本`};
    }
  } else if (!copySrc.includes(WRAPPER_MARK) || !copySrc.includes(REPO_REFRESH_RELATIVE) || /writeFileSync\(\s*factsPath/.test(copySrc) || copySrc.includes('createOrReadOfficialFacts')) {
    return {ok: false, code: 'oldfix_refresh_script_diverged', message: `OldFix 的 ${COPY_NAME} 不是轉呼叫 repo 版的包裝檔，已停止以免覆蓋 official-facts`};
  }

  return {
    ok: true,
    code: 'ok',
    message: 'OldFix 將呼叫本輪 worktree 的 repo 版 refresh-page-facts，包裝檔與保護檢查通過',
    repo_script: repoScript,
  };
}

const isMain = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;
if (isMain) {
  const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
  const result = assertOldfixRefreshSource({root: arg('root'), worktree: arg('worktree')});
  console.log(JSON.stringify(result));
  process.exit(result.ok ? 0 : 5);
}
