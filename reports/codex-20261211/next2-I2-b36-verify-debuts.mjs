import fs from 'node:fs';
import {parseOfficialPage,STUDIOS} from '../../scripts/editorial/fetch-official-facts.mjs';
const root=process.argv[2],out=[];
const rows=[
 ['42416','篠原いよ','JUR-012','https://madonna-av.com/works/detail/JUR012'],
 ['43518','葉月まゆ','NPJS-125','https://nanpa-japan.jp/works/detail/NPJS125'],
 ['44414','花宮きょうこ','EBWH-178','https://av-e-body.com/works/detail/EBWH178'],
 ['47206','福原みな','EBWH-211','https://av-e-body.com/works/detail/EBWH211'],
 ['47540','岬ひかり','JUR-039','https://madonna-av.com/works/detail/JUR039'],
 ['47794','城ヶ崎百瀬','JUR-044','https://madonna-av.com/works/detail/JUR044'],
 ['48179','星冬香','ROE-355','https://madonna-av.com/works/detail/ROE355'],
 ['422','真木今日子','PPPD-136','https://oppai-av.com/works/detail/PPPD136'],
 ['47082','二階堂夢','FSDSS-026','https://faleno.jp/top/works/fsdss026/','faleno'],
 ];
for(const[id,name,code,url,template='eight']of rows){try{const r=await fetch(url,{headers:{'user-agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36'},signal:AbortSignal.timeout(22000)}),p=parseOfficialPage({template},await r.text());const actors=p.rows['女優']||p.rows['出演者']||p.rows['出演女優']||[],product=p.rows['品番']||[],genre=p.rows['ジャンル']||[];const e={id,name,code,source_url:url,status:r.status,actors:actors.map(a=>a.text),product,same_actor:actors.some(a=>a.text.replace(/\s/g,'')===name),has_debut_label:/デビュー|debut/iu.test(p.title)||genre.some(a=>/デビュー/.test(a.text)),minor_cue:/高校生|中学生|小学生|未満18|女子高生|女子校生|\bJK\b|J[●○〇]/iu.test(p.title+' '+p.description),profile_links:actors.filter(a=>a.href).map(a=>({name:a.text,url:a.href})),verified_at:'2026-12-11'};out.push(e);console.log(JSON.stringify(e));}catch(error){out.push({id,name,code,source_url:url,error:error.message});}fs.writeFileSync(`${root}/reports/codex-20261211/next2-I2-b36-official-debut-evidence.json`,JSON.stringify(out,null,2)+'\n');await new Promise(r=>setTimeout(r,3000));}
