import fs from 'node:fs';
const root=process.argv[2];
if(!root)throw new Error('Pass batch28 worktree root');
const rows=[
  {id:'26082',url:'https://faleno.jp/top/actress/momo_honda/',grade:'A',kind:'performer_official',values:{birth_date:'1997-05-08',height_cm:168,bust_cm:85,waist_cm:58,hip_cm:86}},
  {id:'27471',url:'https://lightpro.jp/talent/aizukihimari.html',grade:'A',values:{birth_date:'2002-12-15',height_cm:155,bust_cm:87,waist_cm:63,hip_cm:88,cup:'F'},alternative:{url:'https://www.theidolbase.com/actress/aizuki-himari',values:{birth_date:'2002-11-24',height_cm:153,bust_cm:88,waist_cm:60,hip_cm:86}}},
  {id:'26539',url:'https://pub.linx.live/contents/model/5936/',grade:'A',values:{birth_date:'1998-07-17',height_cm:150,bust_cm:92,waist_cm:58,hip_cm:93,cup:'H'},alternative:{url:'https://www.ldzadm.com/actor/mizuki-mei',values:{birth_date:'1999-07-17',height_cm:149,waist_cm:60,hip_cm:88,cup:'G'}}},
  {id:'29105',url:'https://pub.linx.live/contents/model/5448/',grade:'A',values:{birth_date:'2001-03-06',height_cm:152,bust_cm:79,waist_cm:48,hip_cm:77,cup:'C'}},
  {id:'27529',url:'https://www.av-channel.com/c/STARS-573/',grade:'C',values:{debut_work:'STARS-573（出道時署名しおり〔仮〕；商品演員欄為神木麗）'},note:'商品頁同列演員神木麗、品番STARS-573及出道作標籤；只補中性作品識別碼，不混用商品發售日與配信日期。'},
  {id:'26082',url:'https://faleno.jp/top/actress/momo_honda/',grade:'A',values:{debut_work:'本田桃FALENO出道作（官方連結識別碼flns373）'},note:'已讀官方人物頁的出道作品標題及連往/top/works/flns373/的連結；單品頁本次未能讀取，不推定DVD或配信日期。'},
  {id:'28382',url:'https://s1s1s1.com/works/detail/SSIS775',grade:'A',values:{debut_work:'SSIS-775（清原みゆう名義；現名小日向みゆう）',cup:'H'},note:'S1同頁直接列清原みゆう、DVD SSIS775、出道作品標籤與H罩杯；改名關係另有name_change來源。只補中性識別碼與人物欄，不新增作品情節。'},
  {id:'27968',url:'https://lightpro.jp/talent/miyagirie.html',grade:'A',values:{birth_date:'2002-07-31',height_cm:161,bust_cm:82,waist_cm:55,hip_cm:89,cup:'E'},alternative:{url:'https://www.jmadamspa.com/actress/miyagi-rie',values:{bust_cm:86,waist_cm:62,hip_cm:95}}},
  {id:'28777',url:'https://mines-pro.jp/model/10988',grade:'A',values:{birth_date:'2003-02-14',height_cm:164,bust_cm:78,waist_cm:60,hip_cm:90,cup:'D'},alternative:{url:'https://shootch.com/model/%E4%B9%85%E5%92%8C%E5%8E%9F%E3%81%9B%E3%81%84%E3%82%89',values:{cup:'C'}}},
  {id:'28285',url:'https://www.theidolbase.com/actress/asahi-rio',grade:'C',values:{birth_date:'2002-10-22',height_cm:160,bust_cm:89,waist_cm:58,hip_cm:88,cup:'F'},also:'https://www.taxiu.net/people/asahi-rio',note:'中文來源朝日莉緒的單人作品官方署名為朝妃りお（朝日りお），公開資料頁另明列舊名朝日りお；只核對人物，不採其有歧義的出道廠牌說明。'},
  {id:'28865',url:'https://db.avjoho.com/%E6%B8%85%E5%B7%B3%E3%82%8C%E3%81%AE/',grade:'C',values:{birth_date:'1999-02-25',height_cm:154,bust_cm:88,waist_cm:58,hip_cm:87,cup:'E'},also:'https://www.dramaface.com/star/kiyomireno',alternative:{url:'https://www.taxiu.net/people/kiyomi-reno',values:{waist_cm:59,cup:'F'}}},
  {id:'28871',url:'https://db.avjoho.com/%E5%B0%8F%E9%82%A3%E6%B5%B7%E3%81%82%E3%82%84/',grade:'C',values:{birth_date:'1997-04-10',height_cm:150,bust_cm:82,waist_cm:56,hip_cm:90,cup:'E'},note:'日文名與既有中文藝名的關係可由NOWnews公開報導https://www.nownews.com/news/6394585追溯；不改主要顯示名、不推算年齡。'},
  {id:'27777',url:'https://www.idolnest.com/actress/marina-ikeda/',grade:'C',values:{birth_date:'1997-03-30',height_cm:165,bust_cm:95,waist_cm:58,hip_cm:85,cup:'E'},note:'公開人物頁同時列池田マリナ與池田真理奈；只採中性公開資料欄，不採人物描述或私人資訊。'},
  {id:'26610',url:'https://cmore.jp/official/model-kaede.html',grade:'A',values:{birth_date:'2001-04-20',height_cm:170,bust_cm:93,waist_cm:59,hip_cm:88,cup:'F'}},
  {id:'28302',url:'https://www.hanmoto.com/bd/isbn/9784868490258',grade:'B',values:{birth_date:'1990-11-23',height_cm:170,bust_cm:92,waist_cm:62,hip_cm:92,cup:'G'},note:'出版者提交的第一手書誌介紹直接附人物公開資料；刊行時資料，不推算年齡。'},
  {id:'27185',url:'https://seesaawiki.jp/av_name/d/ENDS-257',grade:'C',values:{bust_cm:98,waist_cm:57,hip_cm:88,cup:'E'},note:'只採頁面「一ノ瀬ラムプロフィール」公開欄位，不把其未掛名作品歸屬或其他描述匯入。'},
  {id:'27185',url:'https://www.taxiu.net/people/ichinose-ramu',grade:'C',values:{height_cm:175},alternative:{url:'https://seesaawiki.jp/av_name/d/ENDS-257',values:{height_cm:174}}},
  {id:'28742',url:'https://hito-tsunagi.jp/project/63e5cd1e-93a7-4b57-afcf-c23b85b0a7c7',grade:'B',values:{birth_date:'09-14'},note:'本人發起並署名的公開企劃僅列9月14日，不列出生年；保持月日精度，不與其他出版者的年份拼接，不推算年齡。'},
  {id:'27218',url:'https://www.t-powers.co.jp/talent/%E8%83%A1%E6%A1%83%E3%81%95%E3%81%8F%E3%82%89/',grade:'A',values:{birth_date:'2002-10-29',height_cm:161,bust_cm:89,waist_cm:57,hip_cm:85,cup:'H'},alternative:{url:'https://db.avjoho.com/%E8%83%A1%E6%A1%83%E3%81%95%E3%81%8F%E3%82%89/',values:{cup:'F'}},note:'現行事務所官方H罩杯優先，保留公開庫較早F罩杯為另有說法，不把不同時期資料混為同一值。'},
  {id:'25815',url:'https://madonna-av.com/works/detail/JUL404',grade:'A',values:{debut_work:'JUL-404（叶愛；Madonna出道作）'},note:'普通瀏覽器User-Agent直接讀取官方頁回200，核到叶愛、出道作品標籤與DVD品番JUL404；未引用宣傳情節。'},
  {id:'27218',url:'https://joyu-lab.jp/actress/kurumi-sakura/',grade:'C',values:{debut_work:'MOGI-013（胡桃さくら；もぎたて出道作）'}},
  {id:'27840',url:'https://s1s1s1.com/works/detail/SSIS524',grade:'A',values:{debut_work:'SSIS-524（似鳥日菜；S1出道作）'}},
  {id:'27968',url:'https://s1s1s1.com/works/detail/SSIS553',grade:'A',values:{debut_work:'SSIS-553（宮城理惠／宮城りえ；S1出道作）'}},
  {id:'28669',url:'https://s1s1s1.com/works/detail/SSIS853',grade:'A',values:{debut_work:'SSIS-853（村上悠華；S1出道作）'},note:'以官方單品頁的演員、出道標籤、DVD品番為準；不採公開人物文章誤列的其他日期。'},
  {id:'28285',url:'https://uchuwiki.com/w/%E6%9C%9D%E6%97%A5%E3%82%8A%E3%81%8A',grade:'C',values:{debut_work:'IPZZ-020（朝日りお名義；現名朝妃りお）'},note:'公開人物表逐筆明列IPZZ-020為出道作；官方IP頁本次未能讀取，不以日期早晚推論。'},
  {id:'28302',url:'https://madonna-av.com/works/detail/JUQ268',grade:'A',values:{debut_work:'JUQ-268（葉山小百合／葉山さゆり；Madonna出道作）'}},
  {id:'28742',url:'https://koyoichi.com/articles/1start00632-new-release',grade:'C',values:{debut_work:'STARS-931（渚戀生／渚恋生）'},note:'公開文章直接稱STARS-931為出道作；SOD與AV-channel單品頁本次未能讀取，不把本文其他作品的資訊混入。'},
  {id:'26538',url:'https://moodyz.com/works/detail/MIFD171',grade:'A',values:{debut_work:'MIFD-171（結城りの；MOODYZ出道作）'}},
  {id:'26539',url:'https://moodyz.com/works/detail/MIFD172',grade:'A',values:{debut_work:'MIFD-172（深月めい；MOODYZ出道作）'}},
  {id:'274',url:'https://shukanoshi.com/performers/hasumi-kurea/',grade:'C',values:{debut_work:'BBI-124（蓮実クレア；初次出道作品）'},note:'公開人物頁明列初次出道作品識別碼；不混入2026年復出作品MNGS-038。'},
  {id:'27471',url:'https://db.avjoho.com/%E9%80%A2%E6%9C%88%E3%81%B2%E3%81%BE%E3%82%8A/',grade:'C',values:{debut_work:'FSDSS-448（逢月ひまり；FALENO出道作）'},note:'人物頁出道標題與FANZA商品識別碼1fsdss00448相符；官方單品頁回403，未宣稱已讀其內容。'},
  {id:'27567',url:'https://ideapocket.com/works/detail/IPIT029',grade:'A',values:{debut_work:'IPIT-029（流川莉央；IdeaPocket出道作）'}},
  {id:'27814',url:'https://dahlia-av.jp/works/dldss137/',grade:'A',values:{debut_work:'DLDSS-137（芦名ほのか；DAHLIA出道作）'}},
  {id:'28175',url:'https://oppai-av.com/works/detail/PPPE102',grade:'A',values:{debut_work:'PPPE-102（菊乃らん；OPPAI出道作）'}},
  {id:'28550',url:'https://s1s1s1.com/works/detail/SSIS819',grade:'A',values:{debut_work:'SSIS-819（黒島玲衣；S1出道作）'}},
  {id:'28722',url:'https://s1s1s1.com/works/detail/SSIS696',grade:'A',values:{debut_work:'SSIS-696（歌野こころ名義；現名浅野こころ）'},also:'https://uchuwiki.com/w/%E6%B5%85%E9%87%8E%E3%81%93%E3%81%93%E3%82%8D',note:'官方單品頁列歌野こころ、出道標籤及DVD識別碼；公開人物頁明列2023年改名為浅野こころ，排除合輯OFJE-466。'},
  {id:'28777',url:'https://db.avjoho.com/%E4%B9%85%E5%92%8C%E5%8E%9F%E3%81%9B%E3%81%84%E3%82%89/',grade:'C',values:{debut_work:'SDAB-267（久和原せいら；SOD出道作）'},note:'同名人物頁的出道標題連結至FANZA識別碼1sdab00267；不採未署名作品推測。'},
  {id:'28865',url:'https://madonna-av.com/works/detail/JUQ461',grade:'A',values:{debut_work:'JUQ-461（清巳れの；Madonna出道作）'},note:'官方品番、演員及出道標籤相符；不從宣傳年齡倒推出生年。'},
  {id:'28932',url:'https://db.avjoho.com/%E7%BE%8E%E5%92%B2%E9%9F%B3/',grade:'C',values:{debut_work:'SDAB-284（美咲音；SOD出道作）'},note:'同名人物頁的AV DEBUT標題連結至FANZA識別碼1sdab00284；不以列表排序推論。'},
  {id:'29165',url:'https://s1s1s1.com/works/detail/SONE088',grade:'A',values:{debut_work:'SONE-088（川越にこ；S1出道作）'}},
  {id:'29105',url:'https://moodyz.com/works/detail/MIFD132',grade:'A',values:{debut_work:'MIFD-132（雨宮もな名義；現名藍瀬ミナ）'},also:'https://www.teapawt.org/aisemina/media',note:'官方單品頁列雨宮もな、DVD品番及出道標籤；事務所連結的本人帳號aisemina公開自介鏡像明列舊名雨宮もな／野々宮あめ及2020年10月MOODYZ出道，才建立同一人物關係，不按側欄位置配對。'},
  {id:'27777',url:'https://dasdas.jp/works/detail/DASS051',grade:'A',values:{debut_work:'DASS-051（池田マリナ；DAS出道作）'}},
  {id:'27185',url:'https://www.suruga-ya.jp/kaitori/kaitori_detail/132369123',grade:'C',values:{debut_work:'BOKD-132（一ノ瀬ラム；出道作品）'},note:'零售商品頁同列一ノ瀬ラム、型番BOKD-132及出道標題；不採不同資料庫把2022年列為首次出道的日期。'},
  {id:'28871',url:'https://tktktkooo.livedoor.blog/archives/1076636421.html',grade:'C',values:{debut_work:'DVAJ-193（佐々波綾名義；現名小那海あや）'},also:'https://av-checker.com/kyoen/onamiaya/sawaki/',note:'公開人物頁明列出道作品標題，另一作品索引將相同標題對到DVAJ-193及現名小那海あや；NOWnews改名報導另支持舊名。未以2016或2023最早列表推斷。'},
  {id:'25796',url:'https://www.l-promotion.co.jp/profile.php?id=otsuarisu',grade:'A',values:{birth_date:'1993-12-19',height_cm:161,bust_cm:90,waist_cm:60,hip_cm:99,cup:'J'},note:'現行事務所官方直接列生日及T161/B90(J)/W60/H99；公開庫H罩杯保留為另有說法，不採自稱官方但無授權連結的個人域名。'},
  {id:'27185',url:'https://www.sotwe.com/ramud0gw',grade:'C',values:{birth_date:'07-11'},note:'本人公開帳號Ramud0gw的生日派對告知鏡像明寫7月11日リア誕；只採公開月日，不採活動地點、私下接觸資訊或任何年份推算。'},
  {id:'25796',url:'https://ww.twstalker.com/lpromotion',grade:'C',values:{debut_work:'本人表示無專門出道作（以企畫演出起步）'},note:'已讀事務所轉推本人帳號alice12190216的公開貼文鏡像，原意為「デビュー作もないド企画女優だった」。這是有來源的未有專門作品，不是未知或最早碼推論；不以2016改名或2025專屬首作代替初次。'},
];
const records=[];
for(const row of rows){
  const p=`${root}/data/performer-profiles-extra/cc18-tv-actor-${row.id}.json`;
  const d=fs.existsSync(p)?JSON.parse(fs.readFileSync(p,'utf8')):{schema_version:1,id:`cc18-tv-actor-${row.id}`,facts:{}};
  for(const[field,value]of Object.entries(row.values)){
    const old=d.facts[field]?.[0];
    if(old?.source_grade==='A'&&old.value!==value)throw new Error(`Existing official conflict: ${row.id} ${field}`);
    const next={value,source_url:row.url,verified_at:'2026-12-11',source_grade:row.grade,agreement_count:1,...(row.kind?{source_kind:row.kind}:{}),...(row.grade==='C'?{attribution:'網路公開資料整理'}:{}),...(row.note?{note:row.note}:{})};
    if(old&&old.source_url!==row.url){
      if(old.value===value){next.agreement_count=2;next.also_sources=[{source_url:old.source_url,source_grade:old.source_grade,verified_at:old.verified_at}];}
      else next.variants=[{...old,label:'又譯／另有說法'}];
    }
    const alt=row.alternative?.values[field];
    if(alt!==undefined&&alt!==value)next.variants=[...(next.variants||[]),{value:alt,source_url:row.alternative.url,verified_at:'2026-12-11',source_grade:'C',attribution:'網路公開資料整理',label:'又譯／另有說法'}];
    if(row.also){next.also_sources=[...(next.also_sources||[]),{source_url:row.also,source_grade:'C',verified_at:'2026-12-11'}];next.agreement_count=1+next.also_sources.length;}
    if(old?.variants?.length)next.variants=[...old.variants,...(next.variants||[])];
    if(next.variants)next.variants=[...new Map(next.variants.map(item=>[`${JSON.stringify(item.value)}:${item.source_url}`,item])).values()];
    if(old?.value===value&&old?.also_sources)next.also_sources=[...old.also_sources,...(next.also_sources||[])];
    if(next.also_sources){next.also_sources=[...new Map(next.also_sources.filter(item=>item.source_url!==row.url).map(item=>[item.source_url,item])).values()];next.agreement_count=1+new Set(next.also_sources.map(item=>new URL(item.source_url).hostname)).size;}
    d.facts[field]=[next];
    records.push({id:d.id,field,value,source_url:row.url,source_grade:row.grade,verified_at:'2026-12-11',previous:old?.value??null});
  }
  fs.writeFileSync(p,JSON.stringify(d,null,2)+'\n');
}
fs.writeFileSync(`${root}/reports/codex-20261211/next2-I2-b28-official-fields.json`,JSON.stringify(records,null,2)+'\n');
console.log(records.length);
