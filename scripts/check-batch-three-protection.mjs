import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {batchThreeProtectedPaths, protectedEditorialPaths} from '../src/lib/batch-three-protection.mjs';

const dist = resolve('dist');
const hashes = Object.fromEntries(await Promise.all([...batchThreeProtectedPaths].sort().map(async (href) => [
  href, createHash('sha256').update(await readFile(resolve(dist, href.slice(1), 'index.html'))).digest('hex'),
])));
if (!process.argv[2]) {
  console.log(JSON.stringify(hashes, null, 2));
} else {
  const baseline = JSON.parse(await readFile(process.argv[2], 'utf8'));
  const changed = new Set([...Object.keys(baseline), ...Object.keys(hashes)].filter((href) => baseline[href] !== hashes[href]));
  const matched = [...protectedEditorialPaths].filter((href) => !changed.has(href)).length;
  console.log(`Protected HTML SHA-256: ${matched}/${protectedEditorialPaths.size} match. Including layout pilot: ${batchThreeProtectedPaths.size - changed.size}/${batchThreeProtectedPaths.size}.`);
  if (changed.size) {
    console.error([...changed].join('\n'));
    process.exitCode = 1;
  }
}
