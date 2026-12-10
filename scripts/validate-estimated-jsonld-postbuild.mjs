import {readFile, readdir} from 'node:fs/promises';
import {join, relative, resolve} from 'node:path';
import {load} from 'cheerio';
import {resolveProjectRoot} from '../src/lib/project-root.mjs';

const marker = '推估';

function containsEstimatedValue(value) {
  if (typeof value === 'string') return value.includes(marker);
  if (value !== null && typeof value === 'object') {
    return Object.values(value).some(containsEstimatedValue);
  }
  return false;
}

const dist = resolve(process.argv[2] ?? resolve(resolveProjectRoot(), 'dist'));
const entries = await readdir(dist, {recursive: true, withFileTypes: true});
const htmlPaths = entries
  .filter((entry) => entry.isFile() && /\.html$/iu.test(entry.name))
  .map((entry) => join(entry.parentPath, entry.name))
  .sort();
if (htmlPaths.length === 0) throw new Error(`No HTML files found in ${dist}`);

let scriptCount = 0;
let issueCount = 0;
for (const htmlPath of htmlPaths) {
  const $ = load(await readFile(htmlPath, 'utf8'));
  $('script[type="application/ld+json" i]').each((index, script) => {
    scriptCount += 1;
    const raw = $(script).text();
    const location = `${relative(dist, htmlPath)} (JSON-LD #${index + 1})`;
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      issueCount += 1;
      console.error(`${location}: Invalid JSON-LD: ${error.message}\n${raw}`);
      return;
    }

    if (raw.includes(marker) || containsEstimatedValue(parsed)) {
      issueCount += 1;
      console.error(`${location}: JSON-LD contains "${marker}"\n${raw}`);
    }
  });
}

if (issueCount > 0) {
  process.exitCode = 1;
} else {
  console.log(`Estimated JSON-LD postbuild valid: ${htmlPaths.length} HTML file(s), ${scriptCount} JSON-LD block(s), 0 violations.`);
}
