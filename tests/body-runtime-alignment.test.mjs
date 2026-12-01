import assert from 'node:assert/strict';
import test from 'node:test';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const MODERN_HREF = /https:\/\/video\.dmm\.co\.jp\/(?:av|amateur)\/content\/\?id=/;
const MINUTES = /(\d{2,4})\s*分鐘/g;
const PENDING_DURATION = /片長欄[^。\n]{0,8}(?:仍待核實|尚未核實|待核實)/;

function bodyOf(markdown) {
  const start = markdown.indexOf('\n---\n');
  return start >= 0 ? markdown.slice(start + 5) : markdown;
}

function deliveryMinutes(facts) {
  const hit = (facts.runtimes || []).find((item) => String(item.version || '').includes('配信'));
  return hit && Number.isFinite(hit.minutes) ? hit.minutes : null;
}

export function findBodyRuntimeMismatches(body, facts) {
  if (!MODERN_HREF.test(body)) return [];
  const delivery = deliveryMinutes(facts);
  const issues = [];
  for (const line of body.split(/\n/)) {
    if (!MODERN_HREF.test(line)) continue;
    const minutes = [...line.matchAll(MINUTES)].map((match) => Number(match[1]));
    if (delivery != null) {
      const wrong = minutes.filter((value) => value !== delivery);
      if (wrong.length) {
        issues.push(`modern FANZA 連結句寫了 ${wrong.join('、')} 分鐘，與資料卡配信版 ${delivery} 分鐘不符`);
      }
      if (PENDING_DURATION.test(line)) {
        issues.push(`現代 FANZA 連結句仍寫片長待核實，但資料卡已有配信版 ${delivery} 分鐘`);
      }
    } else if (minutes.length) {
      issues.push(`現代 FANZA 連結句寫了 ${minutes.join('、')} 分鐘，但 official-facts 沒有配信版片長；分鐘數不得跟新版連結寫在一起`);
    }
  }
  return issues;
}

test('a modern FANZA sentence must not keep an old official-page runtime when 配信版 exists', () => {
  const body = '[FANZA 商品頁](https://video.dmm.co.jp/av/content/?id=h_491knmb00131)列官方發售日 2026-08-27、官方頁所列版本片長 120 分鐘。';
  const facts = { runtimes: [{ version: '官方頁', minutes: 120 }, { version: '配信版', minutes: 130 }] };
  assert.deepEqual(findBodyRuntimeMismatches(body, facts), [
    'modern FANZA 連結句寫了 120 分鐘，與資料卡配信版 130 分鐘不符',
  ]);
});

test('a modern FANZA sentence may state the 配信版 runtime', () => {
  const body = '[FANZA 商品頁](https://video.dmm.co.jp/av/content/?id=h_491knmb00131)列官方發售日 2026-08-27、FANZA 商品頁配信版所列片長 130 分鐘。';
  const facts = { runtimes: [{ version: '官方頁', minutes: 120 }, { version: '配信版', minutes: 130 }] };
  assert.deepEqual(findBodyRuntimeMismatches(body, facts), []);
});

test('without a 配信版 record, minutes must not sit on the new-version link line', () => {
  const body = '[FANZA 商品頁](https://video.dmm.co.jp/av/content/?id=agav00182)另列官方發售日 2026-09-22、官方頁片長 122 分鐘。';
  const facts = { runtimes: [{ version: '官方頁', minutes: 122 }] };
  assert.ok(findBodyRuntimeMismatches(body, facts).length > 0);
  const fixed = '[FANZA 商品頁](https://video.dmm.co.jp/av/content/?id=agav00182)另列官方發售日 2026-09-22、導演おPinkみーちゃん。\n既有官方頁資料記錄的版本片長為 122 分鐘；配信版片長尚無紀錄。';
  assert.deepEqual(findBodyRuntimeMismatches(fixed, facts), []);
});

test('published reviews with a modern FANZA href keep body runtimes aligned with official-facts', async () => {
  const reviewDir = path.join(ROOT, 'content/reviews');
  const files = (await readdir(reviewDir)).filter((name) => name.endsWith('.md'));
  const failures = [];
  for (const file of files) {
    const id = file.replace(/\.md$/, '');
    const markdown = await readFile(path.join(reviewDir, file), 'utf8');
    if (!/^publishable:\s*true\s*$/m.test(markdown) && !/^draft:\s*false\s*$/m.test(markdown)) {
      // still check any review that already has a modern product href
    }
    const body = bodyOf(markdown);
    if (!MODERN_HREF.test(body)) continue;
    let facts;
    try {
      facts = JSON.parse(await readFile(path.join(ROOT, 'data/official-facts', `${id}.json`), 'utf8'));
    } catch {
      continue;
    }
    const issues = findBodyRuntimeMismatches(body, facts);
    if (issues.length) failures.push(`${id}: ${issues.join('；')}`);
  }
  assert.deepEqual(failures, []);
});