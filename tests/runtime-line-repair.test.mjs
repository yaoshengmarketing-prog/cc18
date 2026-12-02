import test from 'node:test';
import assert from 'node:assert/strict';
import {repairRuntimeLines, deliveryMinutes} from '../scripts/editorial/lib/runtime-line-repair.mjs';

const facts = {
  runtimes: [
    {version: 'DVD', minutes: 160},
    {version: '配信版', minutes: 161},
  ],
};

test('deliveryMinutes reads the 配信版 row', () => {
  assert.equal(deliveryMinutes(facts), 161);
});

test('repairs mixed DVD and FANZA minutes onto separate lines', () => {
  const markdown = `---\ntitle: 示範\n---\nDVD 版 160 分鐘。配信版可在 https://video.dmm.co.jp/av/content/?id=miab00681 看到，片長 161 分鐘。\n`;
  const repaired = repairRuntimeLines(markdown, facts);
  const lines = repaired.split('\n');
  const fanza = lines.filter((line) => line.includes('video.dmm.co.jp'));
  assert.equal(fanza.length, 1);
  assert.match(fanza[0], /161 分鐘/);
  assert.doesNotMatch(fanza[0], /160 分鐘/);
  assert.match(repaired, /DVD 版 160 分鐘。\n/);
});

test('leaves a clean 配信-only FANZA line unchanged', () => {
  const markdown = `---\ntitle: 示範\n---\n配信版 161 分鐘見 https://video.dmm.co.jp/av/content/?id=miab00681 。\n`;
  assert.equal(repairRuntimeLines(markdown, facts), markdown);
});
