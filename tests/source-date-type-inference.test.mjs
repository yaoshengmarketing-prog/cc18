import assert from 'node:assert/strict';
import test from 'node:test';
import {readdir, readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {
  bodyAfterFrontmatter,
  findSourceDateTypeInferences,
} from '../scripts/editorial/lib/source-date-type-inference.mjs';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

test('來源檔日期與配信開始日同一天，不能寫成可理解為或視為配信開始日', () => {
  const bad = [
    '來源檔日期與官方配信開始日同一天，因此來源檔日期可理解為配信開始日。官方發售日另為 2026-09-15。',
    '本站來源檔日期為 2026-08-20，它與官方配信開始日同一天，可理解為配信開始日，不能據此改寫來源欄位的定義。',
    '與來源檔日期 2026-11-03 是同一天，所以來源檔日期可理解為配信開始日；官方資料沒有另列發售日。',
    '來源檔日期類型尚未核實；因與已核對的配信開始日同日，可理解為配信開始日，但不改稱官方發售日。',
    '本站來源檔日期原值也是 2026 年 11 月 20 日；因它與官方配信開始日同一天，可理解為配信開始日的線索。',
    '來源檔日期與官方配信開始日同一天，可理解為與配信開始日相符，但不改寫為官方發售日。',
    '來源檔日期類型尚未核實，雖與官方配信開始日同一天，可理解為與配信開始相符的日期紀錄。',
    '來源檔日期與官方配信開始日同一天，因此可把它視為配信開始日。',
  ];
  for (const body of bad) {
    assert.ok(
      findSourceDateTypeInferences(body).length > 0,
      `should flag: ${body}`,
    );
  }
});

test('分開記錄、尚未核實，或只說同一天，以及禁止改稱的寫法都通過', () => {
  const good = [
    '本站來源檔記錄的日期為 2026-09-11，該欄本身未標日期類型。[FANZA 商品頁](https://video.dmm.co.jp/av/content/?id=mudr00397)記錄的官方配信開始日也是 2026-09-11；兩筆日期雖然同一天，仍是各自獨立的紀錄，來源檔日期的類型尚未核實，不能據此改稱為配信開始日。',
    '三者數值相同，仍分屬不同欄位，來源檔日期可理解為與配信開始日同日，不能因此改標為官方配信日。',
    '來源的「首次」可理解為本作宣傳定位，不能自行推成演員職涯首作。',
    '官方配信開始日尚無紀錄，不能將來源檔日期直接視為配信開始日。既有官方頁資料記錄的版本片長為 120 分鐘。',
    '來源檔日期類型尚未核實，不能據此改稱為配信開始日；官方發售日、官方配信開始日與來源檔日期三項紀錄各自保留。',
  ];
  for (const body of good) {
    assert.deepEqual(
      findSourceDateTypeInferences(body),
      [],
      `should allow: ${body}`,
    );
  }
});

test('已發布評析正文不得把來源檔日期寫成配信開始日', async () => {
  const reviewDir = path.join(ROOT, 'content/reviews');
  const files = (await readdir(reviewDir)).filter((name) => name.endsWith('.md'));
  const failures = [];
  for (const file of files) {
    const markdown = await readFile(path.join(reviewDir, file), 'utf8');
    const issues = findSourceDateTypeInferences(bodyAfterFrontmatter(markdown));
    if (issues.length) {
      failures.push(`${file.replace(/\.md$/, '')}: ${issues.map((item) => item.phrase).join('；')}`);
    }
  }
  assert.deepEqual(failures, []);
});
