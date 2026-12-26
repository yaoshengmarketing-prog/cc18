import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

// One-off, resumable HTTP evidence collector. No cookies, login or age-gate bypass.
const run = promisify(execFile);
const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error('Usage: node h2-http-recheck.mjs INPUT.json OUTPUT.json');
const source = JSON.parse(fs.readFileSync(input, 'utf8'));
const candidates = source.results.filter(row => [403, 429].includes(row.status));
const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const intervalMs = 3000;
const temp = path.join(path.dirname(output), '.h2-response-temp');
fs.mkdirSync(temp, { recursive: true });
const result = fs.existsSync(output) ? JSON.parse(fs.readFileSync(output, 'utf8')) : {
  startedAt: new Date().toISOString(), sourceCheckedAt: source.checkedAt,
  sourceTotal: source.total, targetCount: candidates.length,
  policy: { method: 'GET', userAgent: ua, perHostIntervalMs: intervalMs, retries: 2, timeoutSeconds: 30, followRedirects: true, cookies: false },
  results: []
};
const known = new Map(result.results.map(row => [row.url, row]));
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
function save() {
  result.updatedAt = new Date().toISOString();
  result.complete = result.results.filter(row => row.complete).length === candidates.length;
  fs.writeFileSync(`${output}.next`, `${JSON.stringify(result, null, 2)}\n`);
  fs.renameSync(`${output}.next`, output);
}
function classify(attempts) {
  const last = attempts.at(-1);
  if (last.ageGate || last.botChallenge || [401, 403, 429].includes(last.status)) return 'restricted';
  if (last.status >= 200 && last.status < 300) return 'normal';
  if (attempts.length >= 3 && attempts.every(a => [404, 410].includes(a.status))) return 'broken';
  return 'unconfirmed';
}
async function check(url, attempt) {
  const key = crypto.createHash('sha256').update(url).digest('hex').slice(0, 24);
  const bodyFile = path.join(temp, `${key}.body`);
  const headerFile = path.join(temp, `${key}.headers`);
  const checkedAt = new Date().toISOString();
  let stdout = '', error = null;
  try {
    ({ stdout } = await run('curl.exe', ['--silent', '--show-error', '--location', '--max-redirs', '8', '--max-time', '30', '--connect-timeout', '12', '--user-agent', ua, '--header', 'Accept: text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', '--dump-header', headerFile, '--output', bodyFile, '--write-out', '%{json}', url], { maxBuffer: 2 * 1024 * 1024 }));
  } catch (failure) {
    stdout = failure.stdout || '';
    error = String(failure.stderr || failure.message).trim().slice(0, 1000);
  }
  let info = {};
  try { info = JSON.parse(stdout); } catch {}
  const body = fs.existsSync(bodyFile) ? fs.readFileSync(bodyFile) : Buffer.alloc(0);
  const html = body.toString('utf8');
  const headers = fs.existsSync(headerFile) ? fs.readFileSync(headerFile, 'utf8') : '';
  const finalUrl = info.url_effective || url;
  const botPattern = /cf-mitigated:\s*challenge|cf-chl-|just a moment|attention required|captcha|access denied|request blocked|too many requests|rate limit|robot check|bot verification|cloudflare ray id/i;
  const row = {
    attempt, checkedAt, status: Number(info.http_code || 0), finalUrl,
    redirectCount: info.num_redirects || 0, seconds: info.time_total || 0,
    ageGate: /age[_-]?check|age[_-]?verification|adult[_-]?check/i.test(finalUrl),
    botChallenge: botPattern.test(html) || botPattern.test(headers),
    title: (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '').replace(/\s+/g, ' ').slice(0, 250),
    responseBytes: body.length,
    responseSha256: crypto.createHash('sha256').update(body).digest('hex'),
    responseHeaders: headers.trim(), error
  };
  fs.rmSync(bodyFile, { force: true });
  fs.rmSync(headerFile, { force: true });
  return row;
}
const groups = Object.groupBy(candidates, row => new URL(row.url).hostname);
await Promise.all(Object.entries(groups).map(async ([host, urls]) => {
  let lastStart = Math.max(0, ...urls.flatMap(row => (known.get(row.url)?.attempts || []).map(attempt => Date.parse(attempt.checkedAt))));
  // Retry after all other URLs on this host, giving servers a long cooldown.
  for (let attempt = 1; attempt <= 3; attempt++) {
    for (const original of urls) {
      let row = known.get(original.url);
      if (row?.complete || (row?.attempts.length || 0) >= attempt) continue;
      if (lastStart) await sleep(Math.max(0, intervalMs - (Date.now() - lastStart)));
      lastStart = Date.now();
      const evidence = await check(original.url, attempt);
      if (!row) {
        row = { url: original.url, firstRoundStatus: original.status, attempts: [], complete: false };
        known.set(original.url, row); result.results.push(row);
      }
      row.attempts.push(evidence);
      row.classification = classify(row.attempts);
      row.complete = row.classification === 'normal' || evidence.ageGate || attempt === 3;
      save();
    }
    console.log(JSON.stringify({ host, attempt, completed: urls.filter(x => known.get(x.url)?.complete).length, total: urls.length, at: new Date().toISOString() }));
  }
}));
save();
if (fs.readdirSync(temp).length === 0) fs.rmdirSync(temp);
console.log(JSON.stringify({ complete: result.complete, counts: Object.fromEntries(Object.entries(Object.groupBy(result.results, row => row.classification)).map(([k, v]) => [k, v.length])) }));
