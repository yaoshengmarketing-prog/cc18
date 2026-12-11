import fs from 'node:fs';
import {load} from 'cheerio';
const root=process.argv[2];
const targets=[['53576','月待青花','seika-tsukimachi'],['53653','森亜秋','aki-mori'],['53657','詩奈キキ','kiki-shiina'],['53874','梓まりの','marino-azusa'],['53986','三枝れい','rei-saegusa'],['54026','命永遠','towa-mikoto'],['54201','有馬せいな','seina-arima'],['54120','秋山美杏','mia-akiyama'],['53772','咲月ひな','hina-satsuki'],['53736','鈴木希','nozomi-suzuki']];
const out=[];
for(const[id,name,slug]of targets){
 const url=`https://unifi.rp-l.com/hotties/${slug}`;
 try{
  const r=await fetch(url,{headers:{'user-agent':'Mozilla/5.0'},signal:AbortSignal.timeout(20000)});
  const dom=load(await r.text());
  const title=dom('h1').first().text().trim();
  const body=dom('body').text().replace(/\s+/g,' ');
  const vals={};
  const birthday=body.match(/Birthday\s*(\d{4}-\d{2}-\d{2})/);
  if(birthday)vals.birth_date=birthday[1];
  for(const[label,field]of [['Height','height_cm'],['Bust','bust_cm'],['Waist','waist_cm'],['Hip','hip_cm']]){const hit=body.match(new RegExp(label+'\\s*(\\d+(?:\\.\\d+)?)\\s*cm'));if(hit)vals[field]=+hit[1];}
  const cup=body.match(/Cup\s*([A-Z])(?:\s|$)/);if(cup)vals.cup=cup[1];
  const row={id,name,source_url:url,status:r.status,title,identity:body.includes(name),values:vals,verified_at:'2026-12-11'};
  out.push(row);console.log(JSON.stringify(row));
 }catch(error){out.push({id,name,source_url:url,error:error.message,values:{}});}
 fs.writeFileSync(`${root}/reports/codex-20261211/next2-I2-b38-public-followup.json`,JSON.stringify(out,null,2)+'\n');
 await new Promise(resolve=>setTimeout(resolve,2500));
}
