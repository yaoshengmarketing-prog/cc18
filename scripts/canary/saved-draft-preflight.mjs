import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';

export function assertNoInternalCopy({movieId, review, search}) {
  for (const [path, content] of Object.entries({'content/reviews': review, 'data/search-content': search})) {
    if (content.includes('題供')) throw Object.assign(new Error(`${movieId}: INTERNAL_TIGONG_COPY in saved ${path} draft`), {workFailure: {code: 'SAVED_DRAFT_COPY', message: 'Saved draft contains internal wording'}});
  }
}

export async function assertSavedDraftClean({root, movieId}) {
  const [review, search] = await Promise.all([
    readFile(resolve(root, 'content/reviews', `${movieId}.md`), 'utf8'),
    readFile(resolve(root, 'data/search-content', `${movieId}.json`), 'utf8'),
  ]);
  assertNoInternalCopy({movieId, review, search});
}
