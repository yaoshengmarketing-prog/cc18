import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {WRAPPER_RELATIVE, assertOldfixRefreshSource} from '../scripts/editorial/lib/assert-refresh-facts-source.mjs';
import {removeTempTree} from '../scripts/lib/remove-temp-tree.mjs';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const wrapperTemplate = readFileSync(join(repoRoot, WRAPPER_RELATIVE));

function writeCopy(dir, contents) {
  mkdirSync(dir, {recursive: true});
  const path = join(dir, 'refresh-page-facts.mjs');
  writeFileSync(path, contents);
  return path;
}

test('preflight accepts the official wrapper and rejects a forked full copy', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cc18-refresh-source-'));
  try {
    writeCopy(dir, wrapperTemplate);
    const ok = assertOldfixRefreshSource({root: dir, worktree: repoRoot});
    assert.equal(ok.ok, true);
    assert.equal(ok.repo_script, join(repoRoot, 'scripts/editorial/refresh-page-facts.mjs'));

    writeCopy(dir, '#!/usr/bin/env node\nwriteFileSync(factsPath, JSON.stringify(facts));\n');
    const diverged = assertOldfixRefreshSource({root: dir, worktree: repoRoot});
    assert.equal(diverged.ok, false);
    assert.equal(diverged.code, 'oldfix_wrapper_diverged');

    const cli = spawnSync(process.execPath, [
      'scripts/editorial/lib/assert-refresh-facts-source.mjs', `--root=${dir}`, `--worktree=${repoRoot}`,
    ], {cwd: repoRoot, encoding: 'utf8'});
    assert.equal(cli.status, 5);
    assert.match(cli.stdout, /oldfix_wrapper_diverged/);
  } finally {
    removeTempTree(dir);
  }
});

test('preflight stops when the repo script loses the retain guard', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cc18-refresh-guard-'));
  try {
    writeCopy(dir, wrapperTemplate);
    mkdirSync(join(dir, 'scripts/editorial/lib'), {recursive: true});
    writeFileSync(join(dir, 'scripts/editorial/refresh-page-facts.mjs'), 'export {}\n');
    writeFileSync(join(dir, WRAPPER_RELATIVE), wrapperTemplate);
    const result = assertOldfixRefreshSource({root: dir, worktree: dir});
    assert.equal(result.ok, false);
    assert.equal(result.code, 'repo_refresh_script_missing_retain_guard');
  } finally {
    removeTempTree(dir);
  }
});

test('running refresh-page-facts does not overwrite an existing official-facts file', {timeout: 120_000}, async () => {
  const id = 'MIDV-553';
  const sourceFacts = join(repoRoot, 'data/official-facts', `${id}.json`);
  const sourceReview = join(repoRoot, 'content/reviews', `${id}.md`);
  assert.equal(existsSync(sourceFacts) && existsSync(sourceReview), true, `fixture ${id} must exist`);

  const dir = mkdtempSync(join(tmpdir(), 'cc18-refresh-retain-run-'));
  try {
    mkdirSync(join(dir, 'data/official-facts'), {recursive: true});
    mkdirSync(join(dir, 'content/reviews'), {recursive: true});
    symlinkSync(join(repoRoot, 'scripts'), join(dir, 'scripts'), 'junction');
    symlinkSync(join(repoRoot, 'src'), join(dir, 'src'), 'junction');
    cpSync(sourceReview, join(dir, 'content/reviews', `${id}.md`));
    const planted = JSON.parse(readFileSync(sourceFacts, 'utf8'));
    planted.checked_at = '2000-01-01';
    planted.title_ja = `RETENTION-PROBE ${planted.title_ja || id}`;
    const factsPath = join(dir, 'data/official-facts', `${id}.json`);
    const plantedBytes = `${JSON.stringify(planted, null, 2)}\n`;
    writeFileSync(factsPath, plantedBytes);
    const out = join(dir, 'brief.json');

    const result = spawnSync(process.execPath, [
      join(repoRoot, 'scripts/editorial/refresh-page-facts.mjs'),
      `--worktree=${dir}`,
      `--id=${id}`,
      `--root=${dir}`,
      `--out=${out}`,
    ], {cwd: repoRoot, encoding: 'utf8', timeout: 90_000});

    assert.equal(result.status, 0, result.stderr || result.stdout || result.error && String(result.error));
    assert.equal(readFileSync(factsPath, 'utf8'), plantedBytes);
    assert.equal(JSON.parse(readFileSync(factsPath, 'utf8')).checked_at, '2000-01-01');
    assert.equal(JSON.parse(readFileSync(factsPath, 'utf8')).title_ja, JSON.parse(plantedBytes).title_ja);
    const brief = JSON.parse(readFileSync(out, 'utf8'));
    assert.ok((brief.notes || []).includes('existing_official_facts_preserved'), JSON.stringify(brief.notes));
  } finally {
    await removeTempTree(dir);
  }
});
