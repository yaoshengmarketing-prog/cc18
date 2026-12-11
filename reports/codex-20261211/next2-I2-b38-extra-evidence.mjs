import fs from 'node:fs';
import * as cheerio from 'cheerio';
import {parseOfficialPage,STUDIOS} from '../../scripts/editorial/fetch-official-facts.mjs';
const root=process.argv[2],out=[];
for(const [id,name,url,studio]of [
 ['54206','石田紗季','https://dahlia-av.jp/works/dldss503/','dahlia'],
 ['53772','咲月ひな','https://muku.tv/works/detail/MUDR370','MOODYZ'],
 ['53986','三枝れい','https://tameikegoro.jp/works/detail/MFYD130','溜池ゴロー'],
 ['53576','月待青花','https://www.style-1.jp/category/actress/tsukimachiseika/',null],
 ['53874','梓まりの','https://www.style-1.jp/category/actress/azusamarino/',null],
]){
 try{const r=await fetch(url,{headers:{'user-agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36'},signal:AbortSignal.timeout(25000)});const html=await r.text(),dom=cheerio.load(html);dom('script,style,nav,footer,header').remove();const text=dom('body').text().replace(/\s+/gu,' ');const p=studio?parseOfficialPage(STUDIOS[studio],html):null;
 const snippets=[...text.matchAll(/.{0,100}(?:デビュー|DEBUT|初AV出演|出演女優).{0,150}/giu)].map(m=>m[0]);
 const links=dom('a[href]').toArray().map(el=>({text:dom(el).text().trim(),url:dom(el).attr('href')})).filter(a=>/kuse00038|デビュー|DEBUT|1[a-z]{3,}\d{4,}/iu.test(a.text+' '+a.url));
 const row={id,name,source_url:url,status:r.status,same_actor:(p?.rows['女優']||p?.rows['出演女優']||[]).some(a=>a.text===name),actors:(p?.rows['女優']||p?.rows['出演女優']||[]).map(a=>a.text),product:p?.rows['品番']||[],has_debut_label:/デビュー|debut/iu.test(p?.title||'')||(p?.rows['ジャンル']||[]).some(a=>/デビュー/iu.test(a.text)),has_first_appearance_text:snippets.some(s=>/初AV出演/iu.test(s)),catalogue_links:links.filter(a=>!a.url.includes('addtoany')).map(a=>a.url),verified_at:'2026-12-11'};out.push(row);console.log(JSON.stringify(row));
 }catch(error){out.push({id,name,source_url:url,error:error.message});}
 fs.writeFileSync(`${root}/reports/codex-20261211/next2-I2-b38-extra-evidence.json`,JSON.stringify(out,null,2)+'\n');await new Promise(r=>setTimeout(r,3000));
}
