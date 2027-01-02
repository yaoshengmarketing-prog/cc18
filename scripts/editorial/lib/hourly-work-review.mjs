export const HOURLY_REVIEW_ERROR = 'HOURLY_EDITORIAL_REVIEW_REQUIRED';
export const EDITORIAL_WORK_ERROR_EXIT = 44;

export function hourlyWorkFailure(job, now = new Date()) {
  const prior = /^HOURLY_EDITORIAL_WORK_FAILURE_([12])$/u.exec(job.last_error_code ?? '');
  const consecutiveFailures = Number(prior?.[1] ?? 0) + 1;
  if (consecutiveFailures >= 3 || job.attempt >= job.max_attempts) {
    return {consecutiveFailures, outcome: 'blocked', errorCode: HOURLY_REVIEW_ERROR, retryAt: null};
  }
  return {
    consecutiveFailures,
    outcome: 'retry',
    errorCode: `HOURLY_EDITORIAL_WORK_FAILURE_${consecutiveFailures}`,
    retryAt: new Date(now.getTime() + 30 * 60_000).toISOString(),
  };
}
