import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {
  ATTRIBUTION_FIELD_LABEL, ATTRIBUTION_TABLE_COLUMNS, CONFLICTING_PROMPT_PATTERNS,
  assertResearchPromptText, findConflictingPromptPhrases, researchBatchPreamble,
} from '../scripts/data/research-prompt-rules.mjs';
import {renderResearchBatches} from '../scripts/data/render-research-batches.mjs';

const root = join(import.meta.dirname, '..');

test('question-list wording that demands official credit evidence is rejected', () => {
  assert.ok(CONFLICTING_PROMPT_PATTERNS.length >= 4);
  assert.throws(
    () => assertResearchPromptText('請附官方署名證據，沒有就寫找不到', 'sample.txt'),
    /official|衝突|conflicts|官方署名證據/u,
  );
  assert.throws(
    () => assertResearchPromptText('本批還必須附可公開核對的證據，只接受可公開核對的證據', 'sample.txt'),
  );
  assert.doesNotThrow(() => assertResearchPromptText('官方資料優先；官方沒寫時，一家來源即可。', 'ok.txt'));
  assert.equal(findConflictingPromptPhrases('必須官方署名').length > 0, true);
});

test('the queue, the generator templates and a rendered 無掛名 batch follow the 2026-12-07 rules', () => {
  const queue = readFileSync(join(root, 'reports/data/deep-research-queue.md'), 'utf8');
  assertResearchPromptText(queue, 'reports/data/deep-research-queue.md');
  assert.match(queue, new RegExp(ATTRIBUTION_FIELD_LABEL));
  assert.match(queue, /一家來源即可/);
  assert.match(queue, /另有說法/);
  assert.equal(queue.includes('是否有獨立官方署名證據'), false);

  const audit = readFileSync(join(root, 'scripts/data/data-completeness-audit.mjs'), 'utf8');
  assertResearchPromptText(audit, 'scripts/data/data-completeness-audit.mjs');

  const preamble = researchBatchPreamble({batch: 5, kind: '無掛名歸戶', count: 15});
  assert.match(preamble, new RegExp(ATTRIBUTION_TABLE_COLUMNS));
  assert.doesNotThrow(() => assertResearchPromptText(preamble, 'preamble'));

  const rendered = renderResearchBatches({queueMarkdown: queue});
  const attribution = rendered.filter((item) => item.kind === '無掛名歸戶');
  assert.ok(attribution.length >= 1);
  for (const batch of rendered) {
    assertResearchPromptText(batch.text, batch.filename);
    assert.match(batch.text, /另有說法/);
  }
});
