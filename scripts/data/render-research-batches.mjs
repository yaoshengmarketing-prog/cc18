// Build / refresh deep-research batch prompt files from the queue and shared preamble.
import {mkdirSync, readFileSync, writeFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {assertResearchPromptText, researchBatchPreamble} from './research-prompt-rules.mjs';

export const KIND_BY_SECTION = {
  '熱門女優': '女優資料',
  '作品補查': '版本／精選集',
  '無掛名作品': '無掛名歸戶',
};

export function parseQueueQuestions(markdown) {
  const questions = [];
  let section = '';
  let current = null;
  for (const line of String(markdown).split(/\r?\n/)) {
    const head = line.match(/^##\s+(.+)\s*$/u);
    if (head && KIND_BY_SECTION[head[1]]) {
      section = head[1];
      current = null;
      continue;
    }
    const title = line.match(/^###\s+(\S+)(?:\s+(.+))?\s*$/u);
    if (title) {
      current = {id: title[1], name: (title[2] || title[1]).trim(), section, kind: KIND_BY_SECTION[section], body: []};
      questions.push(current);
      continue;
    }
    if (current) current.body.push(line);
  }
  for (const question of questions) {
    while (question.body.length && question.body[0] === '') question.body.shift();
    while (question.body.length && question.body.at(-1) === '') question.body.pop();
    question.text = question.body.join('\n').trim();
  }
  return questions.filter((item) => item.kind);
}

export function splitBatches(questions, size = 15) {
  const groups = new Map();
  for (const question of questions) {
    groups.set(question.kind, [...(groups.get(question.kind) ?? []), question]);
  }
  const batches = [];
  let number = 1;
  for (const kind of ['女優資料', '無掛名歸戶', '版本／精選集']) {
    const list = groups.get(kind) ?? [];
    for (let i = 0; i < list.length; i += size) {
      batches.push({batch: number, kind, questions: list.slice(i, i + size)});
      number += 1;
    }
  }
  return batches;
}

export function renderQuestion(question, index) {
  const title = question.name !== question.id ? `${question.id} ${question.name}` : question.id;
  return `（題 ${index}）${title}\n\n${question.text}\n`;
}

export function renderBatch(batch) {
  const text = [
    researchBatchPreamble({batch: batch.batch, kind: batch.kind, count: batch.questions.length}),
    ...batch.questions.map((question, index) => renderQuestion(question, index + 1)),
  ].join('\n').replace(/\n+$/u, '\n');
  assertResearchPromptText(text, `batch-${String(batch.batch).padStart(2, '0')}.txt`);
  return text;
}

export function renderResearchBatches({queueMarkdown, size = 15} = {}) {
  const batches = splitBatches(parseQueueQuestions(queueMarkdown), size);
  return batches.map((batch) => ({
    ...batch,
    filename: `batch-${String(batch.batch).padStart(2, '0')}.txt`,
    text: renderBatch(batch),
  }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = process.cwd();
  const queue = readFileSync(join(root, 'reports/data/deep-research-queue.md'), 'utf8');
  const outDir = process.argv[2] || join(root, 'reports/data/research-batches');
  mkdirSync(outDir, {recursive: true});
  for (const batch of renderResearchBatches({queueMarkdown: queue})) {
    writeFileSync(join(outDir, batch.filename), batch.text);
  }
  for (const name of readdirSync(outDir).filter((item) => /^batch-\d+\.txt$/u.test(item))) {
    assertResearchPromptText(readFileSync(join(outDir, name), 'utf8'), join(outDir, name));
  }
  console.log(JSON.stringify({
    outDir,
    files: readdirSync(outDir).filter((item) => /^batch-\d+\.txt$/u.test(item)).length,
  }));
}
