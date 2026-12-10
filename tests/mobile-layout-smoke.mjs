import {createServer} from 'node:http';
import {readFile, readdir} from 'node:fs/promises';
import {resolve, extname, sep} from 'node:path';
import {chromium} from 'playwright-core';

const dist = resolve(process.argv[2] || 'dist');
const reportOnly = process.argv.includes('--report');
const contentTypes = {'.css':'text/css', '.html':'text/html', '.js':'text/javascript', '.svg':'image/svg+xml'};
const server = createServer(async (req,res) => {
  try {
    const {pathname} = new URL(req.url, 'http://localhost');
    const path = resolve(dist, '.' + decodeURIComponent(pathname) + (pathname.endsWith('/') ? 'index.html' : ''));
    if (!path.startsWith(dist + sep)) { res.writeHead(403).end(); return; }
    res.setHeader('Content-Type', contentTypes[extname(path)] ?? 'application/octet-stream');
    res.end(await readFile(path));
  } catch { res.writeHead(404).end(); }
});
await new Promise(resolveListen => server.listen(0,'127.0.0.1',resolveListen));
let browser;
try {
  browser = await chromium.launch({channel:'chrome',headless:true});
  const page = await browser.newPage({viewport:{width:390,height:844}});
  const base = 'http://127.0.0.1:' + server.address().port;
  await page.route('**/*',route => route.request().url().startsWith(base) ? route.continue() : route.abort());
  const routeGroups = await Promise.all(['works','actresses','series'].map(async family => {
    const dirs = (await readdir(resolve(dist,family),{withFileTypes:true})).filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
    if (dirs.length < 3) throw new Error('Insufficient pages for ' + family);
    return [dirs[0], dirs[Math.floor(dirs.length/2)], dirs.at(-1)].map(id => '/' + family + '/' + id + '/');
  }));
  const results=[];
  for (const path of [...routeGroups.flat(),'/','/latest/','/actresses/']) {
    const response = await page.goto(base+path,{waitUntil:'load'});
    if (!response?.ok()) throw new Error(path+' failed to load');
    const metrics = await page.evaluate(() => {
      const images = [...document.images].filter(img => img.getClientRects().length && img.clientWidth);
      return {
        width:document.documentElement.scrollWidth,
        wideTables:[...document.querySelectorAll('table')].filter(table => table.getBoundingClientRect().width > 390).length,
        duplicateVisibleImageURLs:images.length-new Set(images.map(img=>img.getAttribute('src'))).size,
        smallImages:images.filter(img=>img.clientWidth<80).length,
        loadedImages:images.filter(img=>img.naturalWidth>0).length,
        distortedImages:images.filter(img=>img.naturalWidth>0 && img.clientHeight>0
          && getComputedStyle(img).objectFit==='fill'
          && Math.abs((img.clientWidth/img.clientHeight)/(img.naturalWidth/img.naturalHeight)-1)>0.05).length,
        primaryNavRows:new Set([...document.querySelectorAll('.header-main nav a')]
          .filter(link=>link.getClientRects().length)
          .map(link=>Math.round(link.getBoundingClientRect().top))).size,
        promoCards:document.querySelectorAll('[data-promo-picks] [role="listitem"]').length,
        overflows: [...document.querySelectorAll('header nav, main h1, main table, main iframe, main img')].flatMap(node=>{
          const rect=node.getBoundingClientRect();
          return rect.right>391 ? [node.tagName + ':' + Math.round(rect.right)] : [];
        }),
      };
    });
    results.push({path,...metrics});
  }
  console.log(JSON.stringify(results,null,2));
  if(!reportOnly && results.some(row=>row.width>390)) process.exitCode=1;
} finally {
  await browser?.close();
  server.close();
}
