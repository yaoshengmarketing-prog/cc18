import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildWorkPublicProfile} from '../src/lib/work-public-profile.mjs';

const source = 'https://deeps.net/item/detail.php?dvmm-457';
const record = (id = 'DVMM-457', url = source, minutes = 125) => ({id, facts: {
  dvd_runtime: [{value: minutes, source_url: url, source_grade: 'A', verified_at: '2026-12-07'}],
  streaming_runtime: [{value: 127, source_url: 'https://video.dmm.co.jp/av/content/?id=dvmm00457', source_grade: 'A'}],
}});
test('DVMM-457 unversioned studio runtime preserves numbers and streaming edition', () => {
  const rows = buildWorkPublicProfile(record()).rows;
  assert.equal(rows[0].label, '片商單品頁片長（未標版本）');
  assert.equal(rows[0].items[0].text, '125 分鐘');
  assert.equal(rows[1].label, '配信片長');
  assert.equal(rows[1].items[0].text, '127 分鐘');
});
test('another work, another source or changed runtime retains ordinary DVD label', () => {
  for (const r of [record('ZZ-201'), record('DVMM-457', 'https://example.com/dvd'), record('DVMM-457', source, 126)]) {
    assert.equal(buildWorkPublicProfile(r).rows[0].label, 'DVD 片長');
  }
});
test('real data, facts and unchanged FAQ agree on runtime versions', async () => {
  const json = async (p) => JSON.parse(await readFile(new URL(p, import.meta.url), 'utf8'));
  const extra = await json('../data/official-facts-extra/DVMM-457.json');
  const facts = await json('../data/official-facts/DVMM-457.json');
  assert.equal(buildWorkPublicProfile(extra).rows.find(r => r.key === 'dvd_runtime').label, '片商單品頁片長（未標版本）');
  assert.ok(facts.runtimes.some(r => r.version === '官方單品頁' && r.minutes === 125));
  assert.ok(facts.runtimes.some(r => r.version === '配信版' && r.minutes === 127));
  const review = await readFile(new URL('../content/reviews/DVMM-457.md', import.meta.url), 'utf8');
  assert.match(review, /未另標 DVD 或配信版/);
  assert.match(review, /配信版為 127 分鐘/);
});
