import fs from 'node:fs';
import {load} from 'cheerio';
import {parseOfficialPage} from '../../scripts/editorial/fetch-official-facts.mjs';
const root=process.argv[2];
const targets=[['53736','鈴木希','https://s1s1s1.com/works/detail/SNOS081'],['53786','早坂奏音','https://s1s1s1.com/works/detail/SNOS130'],['53986','三枝れい','https://tameikegoro.jp/works/detail/MFYD130'],['53653','森亜秋','https://tameikegoro.jp/works/detail/MFYD107'],['54120','秋山美杏','https://honnaka.jp/works/detail/HMN857']];
const out=[];
const fetchPage=url=>fetch(url,{headers:{'user-agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36'},signal:AbortSignal.timeout(20000)});
for(const[id,name,product_url]of targets){
 try{
  const a=await fetchPage(product_url);
  const parsed=parseOfficialPage({template:'eight'},await a.text());
  const actor=parsed.rows['女優']?.find(x=>x.text===name);
  if(a.status!==200||!actor?.href){out.push({id,name,product_url,product_status:a.status,no_actor_link:true});continue;}
  const url=new URL(actor.href,product_url).href;
  await new Promise(r=>setTimeout(r,2500));
  const r=await fetchPage(url);const dom=load(await r.text());
  const body=dom('body').text().replace(/\s+/g,' ');
  const section=body.split('プロフィール')[1]?.split('WORKS')[0]||'';
  const vals={};
  const date=section.match(/誕生日\s*(\d{4})年(\d{1,2})月(\d{1,2})日/);
  if(date)vals.birth_date=`${date[1]}-${date[2].padStart(2,'0')}-${date[3].padStart(2,'0')}`;
  const height=section.match(/身長\s*(\d+)cm/);if(height)vals.height_cm=+height[1];
  for(const[label,field]of [['B','bust_cm'],['W','waist_cm'],['H','hip_cm']]){const hit=section.match(new RegExp(label+'\\s*(\\d+)cm'));if(hit)vals[field]=+hit[1];}
  const cup=section.match(/B[^W]*?\(([A-Z]+)\)/);if(cup)vals.cup=cup[1];
  const row={id,name,source_url:url,source_product_url:product_url,status:r.status,values:vals,profile_section:section.trim(),verified_at:'2026-12-11'};
  out.push(row);console.log(JSON.stringify(row));
 }catch(error){out.push({id,name,product_url,error:error.message});}
 fs.writeFileSync(`${root}/reports/codex-20261211/next2-I2-b38-maker-profiles.json`,JSON.stringify(out,null,2)+'\n');
 await new Promise(r=>setTimeout(r,2500));
}
