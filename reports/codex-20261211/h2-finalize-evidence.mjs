import fs from 'node:fs';
import crypto from 'node:crypto';

// Run only after the resumable collector has finished writing this file.
const file = process.argv[2];
if (!file) throw new Error('Usage: node h2-finalize-evidence.mjs EVIDENCE.json');
const audit = JSON.parse(fs.readFileSync(file, 'utf8'));
if (!audit.complete) throw new Error('The HTTP collector has not finished. Evidence was not changed.');
const challengeTitle = /just a moment|attention required|captcha challenge|access denied|request blocked|robot check|bot verification|確認您的連線是安全的/i;
const relevantHeader = /^(?:HTTP\/|server:|location:|retry-after:|cf-mitigated:|x-vercel-mitigated:|content-type:|content-length:)/i;
for (const row of audit.results) {
  for (const attempt of row.attempts) {
    const title = attempt.title ?? attempt.errorPageTitle ?? '';
    // A legitimate page may contain an embedded captcha script. That alone is
    // not evidence that its content was replaced by a bot challenge.
    attempt.botChallenge = challengeTitle.test(title)
      || /(?:cf-mitigated:\s*challenge|x-vercel-mitigated:\s*(?:challenge|deny))/i.test(attempt.responseHeaders || '');
    attempt.softNotFound ??= attempt.status === 200 && /404|not found|見つかりません|ページがありません/i.test(title);
    attempt.pageTitlePresent ??= Boolean(title);
    attempt.pageTitleSha256 ??= crypto.createHash('sha256').update(title).digest('hex');
    if (attempt.botChallenge || attempt.status >= 400) attempt.errorPageTitle = title;
    delete attempt.title;
    attempt.responseHeaders = (attempt.responseHeaders || '').split(/\r?\n/).filter(line => relevantHeader.test(line)).join('\n');
  }
  const good = row.attempts.find(a => a.status >= 200 && a.status < 300 && !a.ageGate && !a.botChallenge && !a.softNotFound);
  const gated = row.attempts.find(a => a.ageGate);
  const last = row.attempts.at(-1);
  if (good) {
    row.classification = 'normal';
    row.reason = row.attempts.some(a => a.status >= 400) ? 'HTTP 2xx reached; intermittent blocking also observed' : 'HTTP 2xx reached without an access gate';
    row.successfulAccessAt = good.checkedAt;
  } else if (gated) {
    row.classification = 'restricted';
    row.reason = 'Age verification endpoint reachable; underlying product page not verified';
  } else if ([401, 403, 429].includes(last.status) || last.botChallenge) {
    row.classification = 'restricted';
    row.reason = last.botChallenge ? 'Explicit bot/access challenge response' : `HTTP ${last.status} access restriction; no evidence of deletion`;
  } else if (row.attempts.length >= 3 && row.attempts.every(a => [404, 410].includes(a.status))) {
    row.classification = 'broken';
    row.reason = 'HTTP 404/410 reproduced in all three attempts';
  } else {
    row.classification = 'unconfirmed';
    row.reason = 'Transport/server error or ambiguous response; insufficient evidence to remove link';
  }
}
audit.finalizedAt = new Date().toISOString();
audit.headerPolicy = 'Only HTTP status, server, redirect location, retry-after, mitigation, content-type and content-length retained. Cookies and tracking identifiers omitted.';
audit.classificationPolicy = 'Any successful ungated HTTP 2xx beats intermittent restriction. Age gates are restricted, not product verification. Only three consistent 404/410 responses count as broken; other server errors stay unconfirmed.';
audit.counts = Object.fromEntries(Object.entries(Object.groupBy(audit.results, row => row.classification)).map(([key, rows]) => [key, rows.length]));
fs.writeFileSync(file, `${JSON.stringify(audit, null, 2)}\n`);
console.log(JSON.stringify(audit.counts));
