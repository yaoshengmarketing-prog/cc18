import fs from 'node:fs';
const root=process.argv[2];
const rows=[
 {id:'47519',url:'https://seesaawiki.jp/av_name/d/SDAB-135',grade:'C',values:{debut_work:'SDAB-135（武田エレナ名義）'},note:'公開作品識別頁明載坂本りお出演舊名武田エレナ、品番及AVデビュー標記，另人物表已核明改名關聯；只記識別碼，不混DVD與配信日期。'},
 {id:'48814',url:'https://www.ys-entertainment.jp/'+encodeURIComponent('青葉はる'),grade:'A',values:{birth_date:'2004-12-31',height_cm:153,bust_cm:83,waist_cm:54,hip_cm:85,cup:'C'},note:'已實讀Ys官方青葉はる人物頁；PIYO240三人cast中鳥羽いく、白鳥怜兩人完全同字排除後，只剩青葉春對青葉はる，非依排序猜測。'},
 {id:'47541',url:'https://www.ldztoweb.com/tv/takikawa-sumire',also:'https://www.taxiu.net/people/takikawa-sumire',also_fields:['height_cm','bust_cm','waist_cm','hip_cm','cup'],grade:'C',values:{birth_date:'1999-10-30',height_cm:164,bust_cm:90,waist_cm:60,hip_cm:87,cup:'G'},note:'Taxiu明列中文名泷川堇與日文滝川すみれ的直接對應，非從堇猜すみれ；另一同名公開表明列生日，尺寸兩家一致。'},
 {id:'422',url:'https://pub.linx.live/contents/model/1847/',grade:'A',values:{birth_date:'1990-09-03',height_cm:160,bust_cm:99,waist_cm:60,hip_cm:88,cup:'H',debut_work:'New Comer（真木今日子，MAX-A）'},note:'LINX本人官方人物頁逐欄及履歷明列2011年1月MAX-A首作New Comer；只取中性短題，未核識別碼不猜填。官方H杯優先，原公開整理I杯保留另說；PPPD136為其後轉籍且有校齡明確詞，不採該作。'},
 {id:'47540',url:'https://r18.gwalk.co.jp/product/'+encodeURIComponent('岬ひかり写真集『START』')+'/',grade:'B',values:{birth_date:'1992-08-01'},note:'出版商Gwalk書籍頁本人profile明載生日，不由三十路推算，列出版資料B級。'},
 {id:'48828',url:'https://darekore.jp/actress/'+encodeURIComponent('宮野桜')+'/',grade:'C',values:{cup:'D'},note:'同名公開人物表明載Dカップ，未以83cm推導罩杯。'},
 {id:'48772',url:'https://joyu-data.com/actress/1102575/debut',grade:'C',values:{debut_work:'SDJS-307'},note:'同名首作頁所列作品本身明示初AV出演，不僅憑配信排序；特典版SDJS307V不另當首作，日期版本待核。'},
 {id:'44606',url:'https://tameikegoro.jp/works/detail/MEYD961',grade:'A',values:{debut_work:'MEYD-961（真北祈名義）'},note:'官方首作標記與DVD品番、舊名真北祈出演者一致；公開人物履歷已明載真北祈→真野祈，保留舊署名。'},
 {id:'47082',url:'https://ja.wikipedia.org/wiki/'+encodeURIComponent('本郷愛'),grade:'C',values:{debut_work:'AV DEBUT（二階堂夢，FALENO）'},note:'已實讀公開履歷2020年首作表與舊名同人記錄，只取中性短題；此頁未列識別碼所以不猜填。官方目前403不繞過，不當S1移籍SSIS852為首作，DVD與配信日期不混填。'},
 {id:'46836',url:'https://cmore.jp/official/model-niizuma.html',grade:'A',values:{birth_date:'1993-12-03',height_cm:160,bust_cm:90,waist_cm:60,hip_cm:88,cup:'H'},note:'官方C-more同名新妻ゆうか人物頁逐欄明載，與MARR015官方署名YUUKA（新妻ゆうか）對應；只補公開演藝資料。'},
 {id:'47083',url:'https://faleno.jp/top/actress/rara/',kind:'performer_official',grade:'A',values:{birth_date:'09-20'},note:'已實讀官方profile誕生日9/20，僅保留月日；不由宣傳年齡補出生年，移籍FNS053不當首次出道。'},
 {id:'4730',url:'https://www.av-channel.com/act/17616/',grade:'C',values:{birth_date:'1985-05-14',height_cm:157,bust_cm:90,waist_cm:61,hip_cm:93,cup:'F'},note:'公開販售平台同名西山明（にしやまめい／Mei Nishiyama）人物欄明列；直接用bare公開網址，未寫入被遮蔽query，不把U70當胸圍。'},
 {id:'47557',url:'https://www.taxiu.net/people/inaba-ruka',also:'https://zh.wikipedia.org/wiki/%E8%8E%89%E8%8E%89%E9%81%99%E9%A6%99',grade:'C',values:{birth_date:'2000-01-08'},note:'兩家公開人物履歷明列生日並明載稲場るか改名莉々はるか；不由年齡推算，未合併人物頁。'},
 {id:'47559',url:'https://www.taxiu.net/people/inaba-ruka',also:'https://zh.wikipedia.org/wiki/%E8%8E%89%E8%8E%89%E9%81%99%E9%A6%99',grade:'C',values:{birth_date:'2000-01-08'},note:'既有原名人物來源對應官方稲場るか125985，公開履歷明載與莉々はるか同人及生日；僅補本ID，不移轉或合併人物頁。'},
 {id:'47559',url:'https://www.av-e-body.com/works/detail/EBOD683',grade:'A',values:{debut_work:'EBOD-683（稲場るか名義）'},note:'官方同名出演者、DVD品番及出道標記已核；不是2024年莉々はるか復活首作EBWH116。'},
 {id:'42416',url:'https://xn--n8j8gl05hyw7a.feti.jp/shinoharaiyo_profile.html',also:'https://joyu-lab.jp/actress/shinohara-iyo/',grade:'C',values:{birth_date:'1994-10-30'},note:'兩家公開同名人物表明列生日；不從出道時30歲反推年份。'},
 {id:'44414',url:'https://okay-av.com/actress/%E8%8A%B1%E5%AE%AE%E3%81%8D%E3%82%87%E3%81%86%E3%81%93/',grade:'C',values:{birth_date:'1990-11-15'},note:'同名人物表生日欄直接明列1990年11月15日，官方人物頁未載此欄，標公開整理C級。'},
 {id:'44606',url:'https://japangirlavbooth.com/debut-2025/mano-inori/',grade:'C',values:{birth_date:'2000-01-07',name_change:'真北祈 → 真野祈'},note:'同名人物表生日欄明列，並明確列出真北祈與真野祈的改名關聯；不是由名字相似或照片推斷。'},
 {id:'47518',url:'https://www.av-lib.com/actress/haruka-nagayama/',grade:'C',values:{height_cm:162,bust_cm:84,waist_cm:57,hip_cm:86,cup:'D'},note:'同名公開人物表逐欄明列尺寸，生日明列非公開，保留空白，不補年齡推估。'},
 {id:'47519',url:'https://avjoyu.jp/actress/39823/',grade:'C',values:{birth_date:'2001-08-08',height_cm:160,bust_cm:82,waist_cm:56,hip_cm:86,cup:'E',name_change:'武田エレナ → 坂本りお'},note:'公開人物表明載武田エレナ舊名與坂本りお同人，生日及尺寸直接列出；不借同音人或作品排序推定。'},
 {id:'48179',url:'https://shukanoshi.com/performers/hoshi-fuyuka/',grade:'C',values:{birth_date:'1981-11-30'},note:'Profile data明載30 November 1981，來源自己標compiled industry records，故C；不是把官方未公開生日冒升官方。'},
 {id:'48389',url:'https://www.ldzdl.com/idol/kashiwagi-fumika',also:'https://kyonyumatome.com/p/kashiwagifumika/',grade:'C',values:{birth_date:'1996-01-01',height_cm:162,bust_cm:98,waist_cm:56,hip_cm:100},note:'兩家同名公開人物表完整生日與尺寸一致；直接採公開欄，不以30歲推算1996或擅設1月1日。'},
 {id:'48491',url:'https://zh.wikipedia.org/wiki/%E6%9C%A8%E6%9D%91%E6%84%9B%E5%BF%83',also:'https://www.renwudang.com/person/kimura-ako',grade:'C',values:{birth_date:'1997-03-04'},note:'兩家公開同名人物頁明列1997年3月4日；不由出道28歲反推年份。'},
 {id:'48772',url:'https://japangirlavbooth.com/debut-2025/moriya-yoshino/',also:'https://thehotwork.com/hotties/yoshino-moriya',grade:'C',values:{birth_date:'1999-11-30',bust_cm:88,waist_cm:60,hip_cm:90},note:'兩家同名公開人物表明列日期與尺寸一致；只取欄位，不採互相衝突的出道年份或年齡敘述。'},
];
const candidates=JSON.parse(fs.readFileSync(`${root}/reports/codex-20261211/next2-I2-b36-candidates.json`,'utf8'));
for(const [id,code]of [['41266','SDAB-322'],['43518','NPJS-125'],['46735','START-277'],['48828','MGOLD-038']]){const e=candidates.find(x=>x.id===id);if(!e?.identity||e.status!==200||!e.matches.some(m=>m.performer_name_in_title&&!m.re_debut_cue))throw new Error('Unverified debut '+id);rows.push({id,url:e.source_url,grade:'C',values:{debut_work:code},note:'已實讀同名人物頁明示本人作品DEBUT／デビュー及對應識別碼，不從最早排序推測，DVD與配信日期待核不混填。'});}
for(const e of JSON.parse(fs.readFileSync(`${root}/reports/codex-20261211/next2-I2-b36-followup-debuts.json`,'utf8')).filter(e=>e.status===200&&e.same_actor&&e.has_debut_label&&!e.minor_cue))rows.push({id:e.id,url:e.source_url,grade:'A',values:{debut_work:e.code},note:'官方同名出演者、DVD品番及首作標記一致；保留識別碼，未混用DVD與配信日期。'});
const debuts=JSON.parse(fs.readFileSync(`${root}/reports/codex-20261211/next2-I2-b36-official-debut-evidence.json`,'utf8'));
for(const e of debuts.filter(e=>e.status===200&&e.same_actor&&e.has_debut_label&&!e.minor_cue&&e.id!=='422'))rows.push({id:e.id,url:e.source_url,grade:'A',values:{debut_work:e.code},note:'官方單品頁同名出演者、DVD品番及出道標記一致，僅記識別碼，不用配信與DVD日期互相代替。'});
const records=[];
for(const row of rows){
  const path=`${root}/data/performer-profiles-extra/cc18-tv-actor-${row.id}.json`;
  const data=fs.existsSync(path)?JSON.parse(fs.readFileSync(path,'utf8')):{schema_version:1,id:`cc18-tv-actor-${row.id}`,facts:{}};
  for(const[field,value]of Object.entries(row.values)){
    const old=data.facts[field]||[];
    if(row.grade==='A'&&old.some(e=>e.source_grade==='A'&&e.value!==value))throw new Error(`Official conflict ${row.id} ${field}`);
    const next={value,source_url:row.url,verified_at:'2026-12-11',source_grade:row.grade,agreement_count:1,...(row.kind?{source_kind:row.kind}:{}),...(row.grade==='C'?{attribution:'網路公開資料整理'}:{}),...(row.note?{note:row.note}:{})};
    if(row.also&&(!row.also_fields||row.also_fields.includes(field))){next.also_sources=[{source_url:row.also,verified_at:'2026-12-11',source_grade:'C'}];next.agreement_count=2;}
    const variants=[...old.filter(e=>e.value!==value).map(e=>({...e,label:'又譯／另有說法'})),...(row.variants?.[field]||[])];
    if(variants.length)next.variants=variants;
    data.facts[field]=[next,...old.filter(e=>!(e.source_url===row.url&&e.source_grade===row.grade&&e.value===value))];
    records.push({id:data.id,field,value,source_url:row.url,source_grade:row.grade,verified_at:'2026-12-11'});
  }
  fs.writeFileSync(path,JSON.stringify(data,null,2)+'\n');
}
fs.writeFileSync(`${root}/reports/codex-20261211/next2-I2-b36-reviewed-fields.json`,JSON.stringify(records,null,2)+'\n');
console.log(records.length);
