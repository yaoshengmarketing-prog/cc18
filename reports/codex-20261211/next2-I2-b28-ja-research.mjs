import fs from 'node:fs';
import {load} from 'cheerio';
const root = process.argv[2];
if (!root) throw new Error('Pass batch28 worktree root');
const maps = JSON.parse(fs.readFileSync('C:/Users/User/cc18-ops/briefs/next2-I2-safe-name-map.json','utf8')).filter(x=>x.batch===28);
const remaining = JSON.parse(fs.readFileSync(`${root}/reports/codex-20261211/next2-I2-batch28-remaining.json`,'utf8'));
const results=[];
const norm=s=>s.normalize('NFKC').replace(/[\s・]/g,'');
for (const row of maps.filter(x=>x.identity_mapping && remaining.find(r=>r.id===x.id)?.remaining.some(f=>f!=='debut_work'))) {
  const names = row.identity_mapping.match(/[^（）()]+/g);
  for (const name of names) {
    const url=`https://db.avjoho.com/${encodeURIComponent(name)}/`;
    try {
      const response=await fetch(url,{headers:{'user-agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36'},signal:AbortSignal.timeout(20000)});
      const $=load(await response.text());
      const title=$('h1').first().text().trim();
      const identity=norm(title.split(/[（(]/)[0])===norm(name);
      const cells={};
      $('table').first().find('tr').each((_,el)=>{const t=$(el).find('th,td').map((_,c)=>$(c).text().replace(/\s+/g,' ').trim()).get();if(t.length>=2)cells[t[0]]=t[1];});
      const date=cells['生年月日']?.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
      const height=cells['身長']?.match(/(\d+(?:\.\d+)?)cm/);
      const bwh=cells['スリーサイズ']?.match(/B\s*(\d+)cm\s*W\s*(\d+)cm\s*H\s*(\d+)cm/);
      const cup=cells['カップ']?.match(/^([A-Z])$/);
      const values={...(date?{birth_date:`${date[1]}-${date[2].padStart(2,'0')}-${date[3].padStart(2,'0')}`} : {}),...(height?{height_cm:+height[1]}:{}),...(bwh?{bust_cm:+bwh[1],waist_cm:+bwh[2],hip_cm:+bwh[3]}:{}),...(cup?{cup:cup[1]}:{})};
      results.push({...row,queriedName:name,source_url:url,status:response.status,title,identity,values:identity?values:{},debutText:identity?cells['デビュー']:undefined,verified_at:'2026-12-11'});
    } catch(error) { results.push({...row,queriedName:name,source_url:url,error:error.message,identity:false,values:{}}); }
    fs.writeFileSync(`${root}/reports/codex-20261211/next2-I2-b28-ja-candidates.json`,JSON.stringify(results,null,2)+'\n');
    console.log(name,JSON.stringify(results.at(-1).values));
    await new Promise(resolve=>setTimeout(resolve,2100));
  }
}
