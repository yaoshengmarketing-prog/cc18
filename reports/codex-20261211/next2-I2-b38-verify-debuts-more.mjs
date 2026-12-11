import fs from 'node:fs';
import {parseOfficialPage,STUDIOS} from '../../scripts/editorial/fetch-official-facts.mjs';
const root=process.argv[2];
const items=[
 ['53868','三比菜々美','JUR-077','Madonna','https://madonna-av.com/works/detail/JUR077'],
 ['54120','秋山美杏','HMN-857','本中','https://honnaka.jp/works/detail/HMN857'],
 ['53650','綾瀬まりあ','MIDA-551','MOODYZ','https://moodyz.com/works/detail/MIDA551'],
 ['53652','壇玲奈','MFYD-110','溜池ゴロー','https://tameikegoro.jp/works/detail/MFYD110'],
 ['53653','森亜秋','MFYD-107','溜池ゴロー','https://tameikegoro.jp/works/detail/MFYD107'],
 ['53725','村流那','CAWD-954','kawaii','https://kawaiikawaii.jp/works/detail/CAWD954'],
 ['53736','鈴木希','SNOS-081','S1','https://s1s1s1.com/works/detail/SNOS081'],
 ['53772','咲月ひな','MUDR-370','MOODYZ','https://moodyz.com/works/detail/MUDR370'],
 ['53786','早坂奏音','SNOS-130','S1','https://s1s1s1.com/works/detail/SNOS130'],
 ['53983','奥井千晴','MIDA-605','MOODYZ','https://moodyz.com/works/detail/MIDA605'],
 ['53984','小松空','PRWF-010','PREMIUM','https://premium-beauty.com/works/detail/PRWF010'],
 ['53995','清水優愛','EBWH-334','E-BODY','https://av-e-body.com/works/detail/EBWH334'],
 ['54118','桃尻うらら','MIDA-643','MOODYZ','https://moodyz.com/works/detail/MIDA643'],
 ['54204','香坂たえ','MIFD-023','MOODYZ','https://moodyz.com/works/detail/MIFD023'],
 ['54206','石田紗季','DLDSS-503','dahlia','https://dahlia-av.jp/works/dldss503/'],
];
const out=[];
for(const[id,name,code,studio,url]of items){
 try{
  const r=await fetch(url,{headers:{'user-agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36'},signal:AbortSignal.timeout(20000)});
  const p=parseOfficialPage(STUDIOS[studio],await r.text());
  const actors=p.rows['女優']||p.rows['出演者']||[];
  const product=p.rows['品番']||[];
  const genres=p.rows['ジャンル']||[];
  const row={id,name,code,source_url:url,status:r.status,actors:actors.map(x=>x.text),product,has_debut_label:genres.some(x=>/デビュー/iu.test(x.text))||/デビュー|debut/iu.test(p.title),same_actor:actors.some(x=>x.text.replace(/\s/g,'')===name),minor_cue:/高校生|中学生|小学生|未満18|女子高生|女子校生|\bJK\b|J[●○〇]/iu.test(p.title+' '+p.description),verified_at:'2026-12-11'};
  out.push(row);console.log(JSON.stringify(row));
 }catch(error){out.push({id,name,code,source_url:url,error:error.message});}
 fs.writeFileSync(`${root}/reports/codex-20261211/next2-I2-b38-official-debut-evidence-more.json`,JSON.stringify(out,null,2)+'\n');
 await new Promise(resolve=>setTimeout(resolve,2500));
}
