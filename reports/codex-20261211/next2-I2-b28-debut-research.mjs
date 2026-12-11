import fs from 'node:fs';
import {load} from 'cheerio';
const root=process.argv[2];
if(!root)throw new Error('Pass batch28 worktree root');
const names={'25796':'乙アリス','26538':'結城りの','26539':'深月めい','27185':'一ノ瀬ラム','274':'蓮実クレア','27471':'逢月ひまり','27567':'流川莉央','27777':'池田マリナ','27814':'芦名ほのか','28175':'菊乃らん','28550':'黒島玲衣','28722':'浅野こころ','28777':'久和原せいら','28865':'清巳れの','28871':'小那海あや','28932':'美咲音','29105':'藍瀬ミナ','29165':'川越にこ'};
const out=[];
for(const[id,name]of Object.entries(names)){
  const url=`https://db.avjoho.com/${encodeURIComponent(name)}/`;
  try{
    const r=await fetch(url,{headers:{'user-agent':'Mozilla/5.0'},signal:AbortSignal.timeout(20000)});
    const dom=load(await r.text());
    const title=dom('h1').first().text().trim();
    const matches=[];
    dom('a[href]').each((_,e)=>{
      const text=dom(e).text().trim();
      if(!/デビュ|debut/iu.test(text))return;
      try{
        const href=new URL(dom(e).attr('href'),url);
        const target=new URL(href.searchParams.get('lurl')||href.href);
        if(!/(?:dmm\.co\.jp|fanza\.jp)$/.test(target.hostname))return;
        const cid=target.searchParams.get('id')||target.href.match(/cid[=/]+([^/?&]+)/)?.[1];
        matches.push({cid:cid||null,source_product_url:target.href,debut_cue:text.match(/デビュー|DEBUT/iu)?.[0]||null,re_debut_cue:/復帰|再デビュ|移籍|再始動/iu.test(text),performer_name_in_title:text.includes(name)});
      }catch{}
    });
    out.push({id,name,source_url:url,status:r.status,identity:title.split(/[（(]/)[0]===name,matches,verified_at:'2026-12-11'});
    console.log(id,name,r.status,JSON.stringify(matches));
  }catch(error){out.push({id,name,source_url:url,error:error.message,matches:[]});}
  fs.writeFileSync(`${root}/reports/codex-20261211/next2-I2-b28-debut-candidates.json`,JSON.stringify(out,null,2)+'\n');
  await new Promise(resolve=>setTimeout(resolve,2100));
}
