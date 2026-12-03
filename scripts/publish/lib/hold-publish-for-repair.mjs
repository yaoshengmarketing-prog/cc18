import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {resolve} from 'node:path';

const countCjk = (text) => [...String(text ?? '')].filter((ch) => /\p{Script=Han}/u.test(ch)).length;

const replaceFrontmatterStatus = (markdown, nextStatus) => String(markdown ?? '').replace(/^status:\s*\S+/m, `status: ${nextStatus}`);

const bodyAfterFrontmatter = (markdown) => {
  const match = String(markdown ?? '').match(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/);
  return match ? markdown.slice(match[0].length) : String(markdown ?? '');
};


// Change only that work's review_status so the rest of the large registry file is untouched.
const setRegistryReviewStatus = (raw, movieId, nextStatus) => {
  const idAt = String(raw).indexOf(`"id": ${JSON.stringify(movieId)}`);
  if (idAt < 0) return {raw, changed: false};
  const recordStart = raw.lastIndexOf('{', idAt);
  const nextRecord = raw.indexOf('\n    {', idAt);
  const recordsEnd = raw.indexOf('\n  ]', idAt);
  const recordEnd = nextRecord >= 0 ? nextRecord : (recordsEnd >= 0 ? recordsEnd : raw.length);
  const slice = raw.slice(recordStart, recordEnd);
  if (!/"review_status": "published"/.test(slice)) return {raw, changed: false};
  const nextSlice = slice.replace(/"review_status": "published"/, `"review_status": ${JSON.stringify(nextStatus)}`);
  return {raw: raw.slice(0, recordStart) + nextSlice + raw.slice(recordEnd), changed: true};
};

// If pre-push checks fail, do not push. Keep the files, clear publish approval,
// and set the work back to draft so it can be repaired. Never delete or unpublish
// a page that already went to main (callers must skip this after a successful push).
export function holdPublishForRepair({root, movieId, reason} = {}) {
  if (!root || !movieId) throw new Error('holdPublishForRepair requires root and movieId');
  const qualityPath = resolve(root, `data/review-quality/${movieId}.json`);
  const reviewPath = resolve(root, `content/reviews/${movieId}.md`);
  const registryPath = resolve(root, 'data/movie-registry.json');
  const result = {movieId, reason: reason ?? null, held: false, files: []};

  let markdown = existsSync(reviewPath) ? readFileSync(reviewPath, 'utf8') : null;
  if (markdown != null) {
    const next = replaceFrontmatterStatus(markdown, 'draft');
    if (countCjk(bodyAfterFrontmatter(next)) < countCjk(bodyAfterFrontmatter(markdown))) {
      throw new Error(`${movieId}: hold-for-repair would reduce body CJK`);
    }
    if (next !== markdown) {
      writeFileSync(reviewPath, next);
      markdown = next;
      result.files.push('review');
    }
  }

  if (existsSync(qualityPath)) {
    const quality = JSON.parse(readFileSync(qualityPath, 'utf8'));
    quality.approved_for_publish = false;
    if (markdown != null) quality.review_sha256 = createHash('sha256').update(markdown).digest('hex');
    writeFileSync(qualityPath, JSON.stringify(quality, null, 2) + '\n');
    result.files.push('quality');
  }

  if (existsSync(registryPath)) {
    const raw = readFileSync(registryPath, 'utf8');
    const updated = setRegistryReviewStatus(raw, movieId, 'draft');
    if (updated.changed) {
      writeFileSync(registryPath, updated.raw);
      result.files.push('registry');
    }
  }

  result.held = result.files.length > 0;
  return result;
}
