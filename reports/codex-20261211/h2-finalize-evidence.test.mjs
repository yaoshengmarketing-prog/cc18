import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

test('HTTP evidence distinguishes a captcha script, an actual challenge, an age gate and an outage', () => {
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'cc18-h2-evidence-test-'));
  const source = path.join(temporary, 'evidence.json');
  const attempt = (status, extra = {}) => ({ status, title: 'Example product', ageGate: false, botChallenge: true, responseHeaders: 'HTTP/1.1 200 OK\r\nSet-Cookie: temporary=value\r\nServer: example\r\nX-Trace-Id: omit-this', ...extra });
  const cases = [
    ['normal-with-captcha-script', [attempt(200)], 'normal'],
    ['actual-challenge', [attempt(200, { title: 'Just a moment...', responseHeaders: 'CF-Mitigated: challenge' })], 'restricted'],
    ['age-gate', [attempt(200, { ageGate: true })], 'restricted'],
    ['broken', [attempt(404), attempt(404), attempt(404)], 'broken'],
    ['outage', [attempt(520), attempt(520), attempt(520)], 'unconfirmed'],
    ['intermittent', [attempt(403), attempt(200), attempt(403)], 'normal'],
    ['soft-not-found', [attempt(200, { title: '404 Not Found' })], 'unconfirmed']
  ];
  try {
    fs.writeFileSync(source, JSON.stringify({ complete: true, results: cases.map(([url, attempts]) => ({ url, attempts })) }));
    const finalizer = fileURLToPath(new URL('./h2-finalize-evidence.mjs', import.meta.url));
    execFileSync(process.execPath, [finalizer, source]);
    const actual = JSON.parse(fs.readFileSync(source, 'utf8'));
    for (const [index, [url, , expected]] of cases.entries()) assert.equal(actual.results[index].classification, expected, url);
    assert(!JSON.stringify(actual).includes('temporary=value'), 'response cookies must be omitted');
    assert(!JSON.stringify(actual).includes('omit-this'), 'trace identifiers must be omitted');
    assert(!actual.results[0].attempts[0].botChallenge, 'embedded captcha scripts must not imply a blocking challenge');
    execFileSync(process.execPath, [finalizer, source]);
    const repeated = JSON.parse(fs.readFileSync(source, 'utf8'));
    assert.deepEqual(repeated.results, actual.results, 'finalization must be repeatable');
  } finally {
    const resolved = path.resolve(temporary);
    assert.equal(path.dirname(resolved), path.resolve(os.tmpdir()));
    assert(path.basename(resolved).startsWith('cc18-h2-evidence-test-'));
    fs.rmSync(resolved, { recursive: true, force: true });
  }
});
