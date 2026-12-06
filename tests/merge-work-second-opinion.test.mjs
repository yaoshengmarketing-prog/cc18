import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {geminiCandidates} from '../scripts/data/merge-second-opinion.mjs';
import {importWorkSecondOpinion, parseGeminiWorkRows, workGeminiCandidates} from '../scripts/data/merge-work-second-opinion.mjs';
import {workPath} from '../scripts/data/import-work-answers.mjs';

const date = '2026-12-07';
const fanza = 'https://video.dmm.co.jp/av/content/?id=zz00901';

test('找不到 with an exclusive-studio explanation is stored, not dropped', () => {
  const rows = geminiCandidates({field: 'exclusive_studio', answer: '找不到（現為企劃單體女優）'});
  assert.equal(rows[0].value, '目前無專屬片商：現為企劃單體女優');
  assert.deepEqual(geminiCandidates({field: 'official_x', answer: '找不到'}), []);
});

test('work second-opinion tables shape edition fields and follow agreement rules', () => {
  const text = [
    '番號\t欄位\t答案\t來源網址',
    `ZZ-901\t配信片長\t120分\t${fanza}`,
    `ZZ-901\t廠牌\tExampleLabel\t${fanza}`,
    'ZZ-901\t官方簡介\t找不到\thttps://example.com/x',
  ].join('\n');
  const {rows} = parseGeminiWorkRows(text);
  assert.equal(rows.length, 3);
  assert.equal(workGeminiCandidates(rows[0])[0].value, 120);
  const root = mkdtempSync(join(tmpdir(), 'work-second-'));
  const first = importWorkSecondOpinion({geminiText: text, root, verifiedAt: date});
  assert.equal(first.totals.added, 2);
  assert.equal(first.totals.not_found, 1);
  const saved = JSON.parse(readFileSync(workPath(root, 'ZZ-901'), 'utf8'));
  assert.equal(saved.facts.streaming_runtime[0].value, 120);
  assert.equal(saved.facts.label[0].source_grade, 'A');
  const again = importWorkSecondOpinion({geminiText: text, root, verifiedAt: date});
  assert.equal(again.totals.written, 0);
});
