export const WORK_FAILURE_PREFIX = 'PUBLISH_WORK:';
export const PUBLISH_FAILURE_RESULT = 'CC18_PUBLISH_FAILURE=';

export function classifyValidationFailure(args, output, movieId) {
  if (args[0]?.endsWith('validate-content.mjs')) {
    const lines = output.trimEnd().split(/\r?\n/u);
    const line = lines.find((value) => value.includes('"event":"content_validation_summary"'));
    const start = lines.findIndex((value, index) => value.trim() === '{'
      && lines[index + 1]?.includes('"event": "content_validation_blockers"'));
    if (!line || start < 0) return null;
    try {
      const {blocker_counts} = JSON.parse(line);
      const {blockers} = JSON.parse(lines.slice(start).join('\n'));
      const count = Object.values(blocker_counts).reduce((sum, value) => sum + value, 0);
      if (count && blockers.length === count && blockers.every(({id}) => id === movieId)) {
        return {code: 'CONTENT_VALIDATION', message: [...new Set(blockers.map(({code}) => code))].join(', ')};
      }
    } catch {}
  }
  if (args.some((arg) => arg.endsWith('body-runtime-alignment.test.mjs'))) {
    const topLevelFailures = output.match(/^not ok \d+ - .+$/gmu) ?? [];
    const ids = [...output.matchAll(/^\s*\+\s*['"]([A-Z0-9]+(?:-[A-Z0-9]+)+):[^\r\n]+/gmu)];
    if (topLevelFailures.length === 1 && topLevelFailures[0].endsWith('published reviews keep body and score-reason runtimes aligned with official-facts')
      && ids.length && ids.every(([, id]) => id === movieId)) {
      return {code: 'BODY_RUNTIME_ALIGNMENT', message: ids.map(([detail]) => detail.trim()).join(' ')};
    }
  }
  if (args[0]?.endsWith('astro-build.mjs')) {
    const line = output.split(/\r?\n/u).find((value) => value.startsWith('CC18_DUPLICATE_PAGE_TITLES='));
    if (!line) return null;
    try {
      const collisions = JSON.parse(line.slice('CC18_DUPLICATE_PAGE_TITLES='.length));
      const current = '/works/' + movieId.toLowerCase() + '/';
      if (collisions.length && collisions.every(({paths}) => paths.includes(current))) {
        return {code: 'PAGE_TITLE_COLLISION', message: collisions.map(({paths}) => paths.join(' / ')).join(', ')};
      }
    } catch {}
  }
  return null;
}

export function publishFailureDisposition(job, error) {
  if (!error.workFailure) {
    return {outcome: job.attempt >= job.max_attempts ? 'failed' : 'retry', errorCode: error.code ?? 'PUBLISH_UNEXPECTED'};
  }
  const repeated = job.last_error_code?.startsWith(WORK_FAILURE_PREFIX);
  return {
    outcome: repeated ? 'blocked' : job.attempt >= job.max_attempts ? 'failed' : 'retry',
    errorCode: WORK_FAILURE_PREFIX + error.workFailure.code,
  };
}
