import assert from 'node:assert/strict';
import test from 'node:test';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const MODERN_HREF = /https:\/\/video\.dmm\.co\.jp\/(?:av|amateur)\/content\/\?id=/;
const MINUTES = /(\d{2,4})\s*分鐘/g;
const PENDING_DURATION = /片長欄[^。\n]{0,8}(?:仍待核實|尚未核實|待核實)|(?:，|；|。|、)片長仍待核實|(?:，|；|。|、)片長尚未核實/;
const LABELED_OFFICIAL = /(?:既有官方頁資料記錄的版本[^。\n\d]{0,20}|(?:(?:DVD|Blu-ray)\s*(?:與|、|及)\s*)?(?:DVD|Blu-ray)\s*版\s*(?:各|片長(?:為)?|為)?\s*)\d{2,4}\s*分鐘/g;
const RUNTIME_DIFFERENCE = /(?:相差|差了)\s*\d{2,4}\s*分鐘/g;
test('既有官方頁片長標註要完整抓到三位數分鐘，不能只剩後兩位', () => {
  const body = '既有官方頁資料記錄的版本片長為 105 分鐘，FANZA 配信版片長為 109 分鐘。';
  const facts = { runtimes: [{ version: '官方頁', minutes: 105 }, { version: '配信版', minutes: 109 }] };
  assert.deepEqual(findCopyRuntimeMismatches('---\n---\n' + body, facts), []);
});

const FANZA_OR_PRODUCT = /FANZA|商品頁/;
const TITLE_KEYS = new Set(['title', 'seoTitle', 'socialTitle']);
const DVD_OR_OFFICIAL_ON_LINE = /DVD\s*版\s*\d{2,4}\s*分鐘|官方頁[^。\n]{0,20}\d{2,4}\s*分鐘|既有官方頁資料記錄的版本[^。\n]{0,20}\d{2,4}\s*分鐘/;

function bodyOf(markdown) {
  const start = markdown.indexOf('\n---\n');
  return start >= 0 ? markdown.slice(start + 5) : markdown;
}

function frontmatterOf(markdown) {
  if (!markdown.startsWith('---')) return '';
  const end = markdown.indexOf('\n---', 3);
  return end >= 0 ? markdown.slice(0, end + 4) : '';
}

function quotedFields(frontmatter) {
  const fields = [];
  const pattern = /^[ \t]*([A-Za-z][\w]*):\s*"(.*)"\s*$/gm;
  let match;
  while ((match = pattern.exec(frontmatter))) {
    fields.push({ key: match[1], value: match[2] });
  }
  return fields;
}

function officialMinutes(facts) {
  const hit = (facts.runtimes || []).find((item) => {
    const version = String(item.version || '');
    return version.includes('官方') || version.includes('DVD');
  });
  return hit && Number.isFinite(hit.minutes) ? hit.minutes : null;
}

export function deliveryMinutes(facts) {
  const hit = (facts.runtimes || []).find((item) => String(item.version || '').includes('配信'));
  return hit && Number.isFinite(hit.minutes) ? hit.minutes : null;
}

function unlabeledMinutes(text) {
  // Remove only the labeled occurrence. The same number can still be misquoted later.
  const unlabeled = text.replace(LABELED_OFFICIAL, ' ').replace(RUNTIME_DIFFERENCE, ' ');
  return [...unlabeled.matchAll(MINUTES)]
    .map((match) => Number(match[1]))
    .filter((value) => value !== 2 && value !== 24);
}

export function findBodyRuntimeMismatches(body, facts) {
  if (!MODERN_HREF.test(body)) return [];
  const delivery = deliveryMinutes(facts);
  const issues = [];
  for (let line of body.split(/\n/)) {
    if (!MODERN_HREF.test(line)) continue;
    // A semicolon can separate two explicitly sourced version clauses on one line.
    const clauses = line.split('；').map((clause) => clause.trim());
    const linked = clauses.filter((clause) => MODERN_HREF.test(clause));
    const dvd = clauses.filter((clause) => /^DVD\s*版\s*(?:片長為?\s*)?\d{2,4}\s*分鐘[。.]?$/u.test(clause));
    const dvdMinutes = (facts.runtimes ?? []).find(({version}) => /DVD/iu.test(version))?.minutes;
    if (clauses.length === 2 && linked.length === 1 && dvd.length === 1
      && Number(dvd[0].match(/\d{2,4}/u)[0]) === dvdMinutes
      && /配信版\s*(?:片長為?\s*)?\d{2,4}\s*分鐘/u.test(linked[0])) {
      line = linked[0];
    }
    if (DVD_OR_OFFICIAL_ON_LINE.test(line)) {
      issues.push('現代 FANZA 連結句同時寫了 DVD／官方頁片長；兩個版本與來源連結要分行書寫');
    }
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

export function findCopyRuntimeMismatches(markdown, facts) {
  const delivery = deliveryMinutes(facts);
  const official = officialMinutes(facts);
  const issues = [];
  const fields = quotedFields(frontmatterOf(markdown))
    .filter((field) => !TITLE_KEYS.has(field.key))
    .map((field) => ({ source: `frontmatter.${field.key}`, text: field.value }));
  const bodyUnits = bodyOf(markdown)
    .split(/(?<=。)|(?<=\n)/)
    .map((text) => text.replace(/\n/g, ' ').trim())
    .filter(Boolean)
    .map((text) => ({ source: 'body', text }));

  for (const { source, text } of [...fields, ...bodyUnits]) {
    if (delivery != null && PENDING_DURATION.test(text) && !/官方頁片長尚未核實/.test(text)) {
      issues.push(`${source} 仍寫片長待核實，但資料卡已有配信版 ${delivery} 分鐘`);
    }
    if (!FANZA_OR_PRODUCT.test(text) && !/既有商品資料/.test(text)) continue;
    const minutes = unlabeledMinutes(text);
    if (!minutes.length) continue;
    if (delivery != null) {
      const wrong = minutes.filter((value) => value !== delivery);
      if (wrong.length) {
        issues.push(`${source} 把 ${wrong.join('、')} 分鐘寫成 FANZA／商品頁或商品資料所列，與資料卡配信版 ${delivery} 分鐘不符`);
      }
    } else {
      const mixed = minutes.filter((value) => value === official || official == null);
      if (mixed.length && !/既有官方頁資料記錄的版本/.test(text)) {
        issues.push(`${source} 把 ${mixed.join('、')} 分鐘寫成 FANZA／商品頁所列，但資料卡沒有配信版；應標「既有官方頁資料記錄的版本」`);
      }
    }
  }
  return issues;
}

test('a modern FANZA sentence must not keep an old official-page runtime when 配信版 exists', () => {
  const body = '[FANZA 商品頁](https://video.dmm.co.jp/av/content/?id=h_491knmb00131)列官方發售日 2026-08-27、官方頁所列版本片長 120 分鐘。';
  const facts = { runtimes: [{ version: '官方頁', minutes: 120 }, { version: '配信版', minutes: 130 }] };
  assert.deepEqual(findBodyRuntimeMismatches(body, facts), [
    '現代 FANZA 連結句同時寫了 DVD／官方頁片長；兩個版本與來源連結要分行書寫',
    'modern FANZA 連結句寫了 120 分鐘，與資料卡配信版 130 分鐘不符',
  ]);
});

test('a modern FANZA sentence must not also state a DVD or official-page runtime, even if the minutes match 配信版', () => {
  const body = '[FANZA 商品頁](https://video.dmm.co.jp/av/content/?id=hhf00111)列 DVD 版 240 分鐘。';
  const facts = { runtimes: [{ version: 'DVD 版', minutes: 240 }, { version: '配信版', minutes: 240 }] };
  assert.deepEqual(findBodyRuntimeMismatches(body, facts), [
    '現代 FANZA 連結句同時寫了 DVD／官方頁片長；兩個版本與來源連結要分行書寫',
  ]);
  const fixed = '[FANZA 商品頁](https://video.dmm.co.jp/av/content/?id=hhf00111)列配信版片長 240 分鐘。\nDVD 版片長為 240 分鐘。';
  assert.deepEqual(findBodyRuntimeMismatches(fixed, facts), []);
});

test('explicit DVD and linked streaming clauses may share a line when both versions match', () => {
  const facts = {runtimes: [{version: 'DVD', minutes: 140}, {version: '配信版', minutes: 136}]};
  const body = 'DVD 版片長為 140 分鐘；[FANZA 商品頁](https://video.dmm.co.jp/av/content/?id=sample001)列配信版片長為 136 分鐘。';
  assert.deepEqual(findBodyRuntimeMismatches(body, facts), []);
  assert.deepEqual(findCopyRuntimeMismatches(body, facts), []);
  assert.ok(findBodyRuntimeMismatches(body.replace('140', '141'), facts).length);
  assert.ok(findBodyRuntimeMismatches(body.replace('136', '140'), facts).length);
  assert.ok(findBodyRuntimeMismatches(body.replace('；', '、'), facts).length);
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

test('score reasons must not attribute an official-page runtime to the FANZA product page', () => {
  const markdown = `---\nselectionScores:\n  dataCompleteness:\n    reason: "番號、演員、片商及來源標籤可核對；FANZA 商品頁另列發售日、122 分鐘片長及導演。"\n---\nbody\n`;
  const facts = { runtimes: [{ version: '官方頁', minutes: 122 }] };
  assert.ok(findCopyRuntimeMismatches(markdown, facts).length > 0);
  const fixed = `---\nselectionScores:\n  dataCompleteness:\n    reason: "番號、演員、片商及來源標籤可核對；FANZA 商品頁另列發售日及導演；既有官方頁資料記錄的版本片長為 122 分鐘。"\n---\n既有官方頁資料記錄的版本片長為 122 分鐘；配信版片長尚無紀錄。\n`;
  assert.deepEqual(findCopyRuntimeMismatches(fixed, facts), []);
});

test('score reasons must use the 配信版 runtime and not say duration is still pending', () => {
  const stale = `---\nselectionScores:\n  dataCompleteness:\n    reason: "既有商品資料列發售日、180 分鐘片長及導演。"\n---\n`;
  const pending = `---\nselectionScores:\n  dataCompleteness:\n    reason: "FANZA 商品頁列出導演，片長仍待核實。"\n---\n`;
  const facts = { runtimes: [{ version: '官方頁', minutes: 180 }, { version: '配信版', minutes: 184 }] };
  const factsPending = { runtimes: [{ version: '配信版', minutes: 187 }] };
  assert.ok(findCopyRuntimeMismatches(stale, facts).length > 0);
  assert.ok(findCopyRuntimeMismatches(pending, factsPending).length > 0);
  const fixed = `---\nselectionScores:\n  dataCompleteness:\n    reason: "既有商品資料列發售日、配信版片長 184 分鐘及導演。"\n---\n`;
  const fixedPending = `---\nselectionScores:\n  dataCompleteness:\n    reason: "FANZA 商品頁列出導演，並列出配信版片長 187 分鐘。"\n---\n`;
  assert.deepEqual(findCopyRuntimeMismatches(fixed, facts), []);
  assert.deepEqual(findCopyRuntimeMismatches(fixedPending, factsPending), []);
});

test('runtime differences are distinct from the FANZA runtime', () => {
  const facts = { runtimes: [{ version: '官方頁', minutes: 150 }, { version: '配信版', minutes: 131 }] };
  const body = '既有官方頁資料記錄的版本片長是 150 分鐘，FANZA 公開資料記錄的配信版片長是 131 分鐘，相差 19 分鐘。';
  assert.deepEqual(findCopyRuntimeMismatches(body, facts), []);
  assert.equal(findCopyRuntimeMismatches(body.replace('131 分鐘', '19 分鐘'), facts).length, 1);
});

test('DVD and Blu-ray runtimes are distinct from the FANZA runtime', () => {
  const facts = { runtimes: [{ version: 'DVD', minutes: 200 }, { version: 'Blu-ray', minutes: 200 }, { version: '配信版', minutes: 197 }] };
  const body = 'S1 列 DVD 與 Blu-ray 版各 200 分鐘；FANZA 公開前端資料列配信版 197 分鐘。';
  assert.deepEqual(findCopyRuntimeMismatches(body, facts), []);
  assert.equal(findCopyRuntimeMismatches(body.replace('197 分鐘', '200 分鐘'), facts).length, 1);
  const separate = 'S1 列 DVD 版 200 分鐘、Blu-ray 版 200 分鐘；FANZA 列配信版 197 分鐘。';
  assert.deepEqual(findCopyRuntimeMismatches(separate, facts), []);
});

test('published reviews keep body and score-reason runtimes aligned with official-facts', async () => {
  const reviewDir = path.join(ROOT, 'content/reviews');
  const files = (await readdir(reviewDir)).filter((name) => name.endsWith('.md'));
  const failures = [];
  for (const file of files) {
    const id = file.replace(/\.md$/, '');
    const markdown = await readFile(path.join(reviewDir, file), 'utf8');
    const body = bodyOf(markdown);
    let facts;
    try {
      facts = JSON.parse(await readFile(path.join(ROOT, 'data/official-facts', `${id}.json`), 'utf8'));
    } catch {
      continue;
    }
    const hasModernHref = MODERN_HREF.test(body);
    const issues = [
      ...(hasModernHref ? findBodyRuntimeMismatches(body, facts) : []),
      // 已換成現代 FANZA 連結的頁，正文與評分理由都不得再把舊版分鐘數說成商品頁所列，或在已有配信版時寫片長待核實。
      ...(hasModernHref ? findCopyRuntimeMismatches(markdown, facts) : []),
    ];
    if (issues.length) failures.push(`${id}: ${issues.join('；')}`);
  }
  assert.deepEqual(failures, []);
});
