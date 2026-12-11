import fs from 'node:fs';import {load} from 'cheerio';
const root=process.argv[2],out=[];
const rows=[
 ['44414','花宮きょうこ','https://okay-av.com/actress/%E8%8A%B1%E5%AE%AE%E3%81%8D%E3%82%87%E3%81%86%E3%81%93/'],
 ['44606','真野祈','https://japangirlavbooth.com/debut-2025/mano-inori/'],
 ['47518','永山遥','https://www.av-lib.com/actress/haruka-nagayama/'],
 ['47519','坂本りお','https://avjoyu.jp/actress/39823/'],
 ['48389','柏木ふみか','https://kyonyumatome.com/p/kashiwagifumika/'],
 ['48772','守屋よしの','https://thehotwork.com/hotties/yoshino-moriya'],
 ['48772','守屋よしの','https://japangirlavbooth.com/debut-2025/moriya-yoshino/'],
 ['47794','城ヶ崎百瀬','https://db.avjoho.com/%E5%9F%8E%E3%83%B6%E5%B4%8E%E7%99%BE%E7%80%AC/'],
 ['47083','RARA','https://faleno.jp/top/actress/rara/'],
 ['46836','新妻ゆうか','https://cmore.jp/official/model-niizuma.html'],
 ['48814','青葉はる','https://www.ys-entertainment.jp/%E9%9D%92%E8%91%89%E3%81%AF%E3%82%8B'],
 ];
for(const[id,name,url]of rows){try{const r=await fetch(url,{headers:{'user-agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36'},signal:AbortSignal.timeout(20000)}),dom=load(await r.text());dom('script,style,footer,header,nav').remove();const body=dom('body').text().replace(/\s+/g,' '),name_present=body.replace(/\s/g,'').includes(name);const profile_cues=[...body.matchAll(/(?:生年月日|生日|誕生日|Birthday|BIRTH|サイズ|Size|スリーサイズ|Three Sizes|三围|身長|Height|身高|カップ|Cup)[^。]{0,105}/giu)].map(m=>m[0]);const e={id,name,source_url:url,status:r.status,title:dom('title').text(),h1:dom('h1').first().text(),name_present,profile_cues,verified_at:'2026-12-11'};out.push(e);console.log(JSON.stringify(e));}catch(error){out.push({id,name,source_url:url,error:error.message});}fs.writeFileSync(`${root}/reports/codex-20261211/next2-I2-b36-profile-followup.json`,JSON.stringify(out,null,2)+'\n');await new Promise(r=>setTimeout(r,3000));}
