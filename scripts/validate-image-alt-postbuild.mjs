import {readFile, readdir, stat, writeFile} from 'node:fs/promises';
import {resolve, relative, sep} from 'node:path';
import {load} from 'cheerio';

const root = resolve(process.argv[2] || 'dist');
const reports = {invalidAlt: [], duplicates: [], missingLocal: [], remoteNotChecked: 0, runtimeMedia: new Set(), pages: 0};
const remote = /^(?:[a-z][a-z+.-]*:|\/\/)/iu;
const localExists = new Map();
async function scan(dir) {
  for (const entry of await readdir(dir, {withFileTypes:true})) {
    const file = resolve(dir, entry.name);
    if (entry.isDirectory()) { await scan(file); continue; }
    if (!entry.name.endsWith('.html')) continue;
    reports.pages++;
    const page = '/' + relative(root,file).split(sep).join('/');
    const $ = load(await readFile(file,'utf8'));
    const seen = new Set();
    for (const image of $('img')) {
      const src = $(image).attr('src')?.trim() ?? '';
      const alt = $(image).attr('alt')?.trim() ?? '';
      if (!/\p{Script=Han}/u.test(alt)) reports.invalidAlt.push({page, src, alt});
      if (!src) { reports.missingLocal.push({page, src}); continue; }
      const target = new URL(src, 'https://site.invalid' + page);
      if (seen.has(target.href)) reports.duplicates.push({page, src});
      seen.add(target.href);
      if (remote.test(src)) { reports.remoteNotChecked++; continue; }
      const filename = resolve(root, '.' + decodeURIComponent(target.pathname));
      if (!localExists.has(filename)) {
        localExists.set(filename, filename.startsWith(root+sep) && (await stat(filename).catch(() => null))?.isFile());
      }
      if (!localExists.get(filename)) {
        if (target.pathname.startsWith('/media/')) reports.runtimeMedia.add(target.pathname);
        else reports.missingLocal.push({page, src});
      }
    }
  }
}

await scan(root);
reports.runtimeMedia = [...reports.runtimeMedia].sort();
if (process.argv[3]) await writeFile(process.argv[3], JSON.stringify(reports,null,2)+'\n');
console.log(JSON.stringify({...reports, duplicates:reports.duplicates.length, missingLocal:reports.missingLocal.length, runtimeMedia:reports.runtimeMedia.length}));
if (reports.invalidAlt.length) process.exitCode = 1;
