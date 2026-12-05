import assert from 'node:assert/strict';
import test from 'node:test';
import {readdir, readFile} from 'node:fs/promises';

for (const [directory, extension] of [
  ['content/reviews', '.md'],
  ['data/search-content', '.json'],
]) {
  test(`${directory} must not contain 題供`, async () => {
    const root = new URL(`../${directory}/`, import.meta.url);
    const files = (await readdir(root, {withFileTypes: true}))
      .filter((entry) => entry.isFile() && entry.name.endsWith(extension))
      .map((entry) => entry.name)
      .sort();
    const failures = [];
    for (const file of files) {
      const content = await readFile(new URL(file, root), 'utf8');
      if (content.includes('題供')) {
        failures.push(`${file.slice(0, -extension.length)}: ${directory}/${file}`);
      }
    }
    assert.deepEqual(failures, [], `Replace 題供 with 本站來源檔提供的…:\n${failures.join('\n')}`);
  });
}
