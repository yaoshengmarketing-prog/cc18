import fs from 'node:fs';
import {load} from 'cheerio';
const root=process.argv[2];
if(!root)throw new Error('Pass batch38 worktree root');
const maps=JSON.parse(fs.readFileSync('C:/Users/User/cc18-ops/briefs/next2-I2-set-name-map.json','utf8')).filter(x=>x.batch===38);
fs.mkdirSync(`${root}/reports/codex-20261211`,{recursive:true});
fs.writeFileSync(`${root}/reports/codex-20261211/next2-I2-b38-name-evidence.json`,JSON.stringify(maps,null,2)+'\n');
const out=[];
const norm=s=>s.normalize('NFKC').replace(/[\s・]/g,'');
for(const row of maps){
  const name=row.identity_mapping||row.name;
  const url=`https://db.avjoho.com/${encodeURIComponent(name)}/`;
  try{
    const r=await fetch(url,{headers:{'user-agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36'},signal:AbortSignal.timeout(20000)});
    const dom=load(await r.text());
    const title=dom('h1').first().text().trim();
    const identity=norm(title.split(/[（(]/)[0])===norm(name);
    const cells={};
    dom('table').first().find('tr').each((_,el)=>{const t=dom(el).find('th,td').map((_,c)=>dom(c).text().replace(/\s+/g,' ').trim()).get();if(t.length>=2)cells[t[0]]=t[1];});
    const values={};
    const date=cells['生年月日']?.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
    const height=cells['身長']?.match(/(\d+(?:\.\d+)?)cm/);
    const bwh=cells['スリーサイズ']?.match(/B\s*(\d+)cm\s*W\s*(\d+)cm\s*H\s*(\d+)cm/);
    const cup=cells['バスト']?.match(/([A-Z])カップ/);
    if(date)values.birth_date=`${date[1]}-${date[2].padStart(2,'0')}-${date[3].padStart(2,'0')}`;
    if(height)values.height_cm=+height[1];
    if(bwh)Object.assign(values,{bust_cm:+bwh[1],waist_cm:+bwh[2],hip_cm:+bwh[3]});
    if(cup)values.cup=cup[1];
    const matches=[];
    dom('a[href]').each((_,e)=>{
      const text=dom(e).text().trim();
      if(!/デビュ|debut/iu.test(text))return;
      try{
        const href=new URL(dom(e).attr('href'),url);
        const target=new URL(href.searchParams.get('lurl')||href.href);
        if(!/(?:dmm\.co\.jp|fanza\.jp)$/.test(target.hostname))return;
        const cid=target.searchParams.get('id')||target.href.match(/cid[=/]+([^/?&]+)/)?.[1];
        matches.push({cid:cid||null,source_product_url:target.href,debut_cue:text.match(/デビュー|DEBUT/iu)?.[0]||null,re_debut_cue:/復帰|再デビュ|移籍|再始動/iu.test(text),performer_name_in_title:norm(text).includes(norm(name))});
      }catch{}
    });
    out.push({...row,queriedName:name,source_url:url,status:r.status,title,identity,values,matches,verified_at:'2026-12-11'});
    console.log(row.id,name,r.status,JSON.stringify(values),JSON.stringify(matches));
  }catch(error){out.push({...row,queriedName:name,source_url:url,error:error.message,matches:[]});}
  fs.writeFileSync(`${root}/reports/codex-20261211/next2-I2-b38-candidates.json`,JSON.stringify(out,null,2)+'\n');
  await new Promise(resolve=>setTimeout(resolve,2100));
}
