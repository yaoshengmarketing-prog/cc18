import fs from 'node:fs';
const root=process.argv[2];
if(!root)throw new Error('Pass batch38 worktree root');
const rows=[
  {id:'53727',url:'https://db.avjoho.com/%E4%B8%83%E7%80%AC%E6%B8%A9/',grade:'C',values:{birth_date:'1998-10-14'},note:'公開DB與既有媒體1999-03-21不同；家數各1時保留較可靠既有B級媒體為選定值，這筆C級作另說，不以新寫入順序覆蓋。'},
  {id:'54204',url:'https://db.avjoho.com/%E9%A6%99%E5%9D%82%E3%81%9F%E3%81%88/',grade:'C',values:{birth_date:'1997-03-30'},note:'公開DB生日與LIGHT官方1997-10-17不同；保留官方A優先，此筆C僅列另說，不覆蓋官方生日。'},
  {id:'54077',url:'https://db.avjoho.com/%E5%B9%B3%E4%BA%95%E6%A0%9E%E5%A5%88/',grade:'C',values:{debut_work:'SDNM-250（平井栞奈名義）'},note:'舊名人物頁明列2020年10月8日及AV DEBUT作品，連結CID1sdnm00250；改名已有媒體採訪，不用作品最早排序推定。'},
  {id:'53579',url:'https://www.adultinfo.space/en/actresses/yoda-hikage/',grade:'C',values:{debut_work:'人事部 与田ひかげ 初AV出演'},note:'公開人物專題明確稱此標題為首作，並列2026年1月27日；先收錄已確認標題，不把配信版與DVD版日期或品番硬湊在一起。'},
  {id:'54204',url:'https://db.avjoho.com/%E9%A6%99%E5%9D%82%E3%81%9F%E3%81%88/',grade:'C',values:{debut_work:'MIFD-023'},note:'採公開同名人物資料頁直接列出的出道作品連結CID mifd00023，標C；官方單品頁未列現名出演者，因此沒有升A，也未借其他舊名人物的身材或生日。'},
  {id:'53986',url:'https://www.avloom.com/av100/2667?page=5',grade:'C',values:{birth_date:'1995',bust_cm:85},note:'人物表逐項明列出生年1995與85/64/93，並列MFYD130等現名作品；生日只保留來源的年精度，不由31歲計算，也不套用2020年同名寫真人物。'},
  {id:'53772',url:'https://www.ldzadm.com/actor/satsuki-hina',grade:'C',values:{birth_date:'2005-06-27',bust_cm:76,waist_cm:54,hip_cm:78,cup:'A'},variants:{cup:[{value:'AAA',source_url:'https://zen5d8e08.twstalker.com/krone_mng',verified_at:'2026-12-11',source_grade:'C',label:'又譯／另有說法'}]},note:'同名資料頁明列完整生日尺寸，且KRONE與MUDR370作品一致；罩杯A也與官方早期單品文案相符，優先採A。經紀帳號鏡像收錄本人自介AAA，保留為另說；不擴充官方契約接受社群鏡像。'},
  {id:'54007',url:'https://www.sotwe.com/tsukino_ayachan',grade:'C',values:{name_change:'月乃あや → 和栗ゆゆ'},note:'本人公開藝人帳號聲明鏡像明確說明改名前後名，並稱經紀公司仍為クローネ；不是依相同讀音或照片配對。'},
  {id:'54077',url:'https://antenna.jp/articles/28067028',grade:'B',values:{name_change:'平井栞奈 → 平泉栞奈'},note:'日刊SPA採訪公開轉載明確記載舊藝名平井栞奈與現名平泉栞奈；只補演藝改名，不涉及本名或私人帳號。'},
  {id:'54120',url:'https://unifi.rp-l.com/hotties/mia-akiyama',grade:'C',values:{birth_date:'2005-12-30'},note:'同名公開人物表生日欄直接明列完整日期；只按公開欄位收錄C級，不採文中年齡敘述倒推。'},
  {id:'53786',url:'https://www.ldzadm.com/actor/hayasaka-kanon',grade:'C',values:{birth_date:'2005-10-30'},variants:{birth_date:[{value:'2005-04-04',source_url:'https://glcon.kr/actress/14076-%ED%95%98%EC%95%BC%EC%82%AC%EC%B9%B4-%EC%B9%B4%EB%85%BC',verified_at:'2026-12-11',source_grade:'C',label:'又譯／另有說法'}]},note:'官方未公開生日，兩家公開日期各一家；採同時列正確尺寸及SNOS130的較完整人物資料庫，保留另一家4月4日為另說，不只採相同年份作同意票。'},
  {id:'54077',url:'https://www.ldzdl.com/idol/pingjingkannai',grade:'C',values:{bust_cm:86,waist_cm:59,hip_cm:88,cup:'D'},note:'媒體採訪明確記平井栞奈現改名平泉栞奈；公開人物表同列身高168與6月30日，可補原名公開尺寸，生日保留官方月日不覆寫。'},
  {id:'53736',url:'https://www.ldzadm.com/actor/suzuki-nozomi',grade:'C',also:'https://www.taxiu.net/people/suzuki-nozomi',values:{birth_date:'2004-08-24',height_cm:163,bust_cm:87,waist_cm:59,hip_cm:88,cup:'G'},note:'兩家同名公開人物表、經紀公司S Flirt及SNOS081作品對應一致；官方人物頁未公開這些欄位，故標C，不用介紹的20歲反推年份。'},
  {id:'53995',url:'https://www.ldzadm.com/actor/shimizu-yua',grade:'C',values:{birth_date:'2004-11-30',bust_cm:92,waist_cm:58,hip_cm:92},note:'公開人物表同列清水優愛及EBWH334；官方人物頁三圍為--，採公開整理C值，沒有把它升為官方數據。'},
  {id:'53576',url:'https://www.avfuzoku-soap-deli.com/ta-avzyoyu/',grade:'C',values:{height_cm:153,bust_cm:83,waist_cm:55,hip_cm:84},note:'同名專業人物條目明列T153/B83/W55/H84，只取公開尺寸，不收集服務地點或個人資訊。'},
  {id:'54035',url:'https://naigaitimes.com/entertainment-news/79903/?source=alongside',grade:'B',values:{debut_work:'甘いくちびる（首張寫真DVD；ENFD-4238）'},note:'2017年2月6日採訪明確稱此DVD為出道作，品番另由樂天商品頁核對；此為寫真DVD出道，不暗示成人電影出道。'},
  {id:'54007',url:'https://db.avjoho.com/%E6%9C%88%E4%B9%83%E3%81%82%E3%82%84/',grade:'C',values:{debut_work:'SDAM-135（月乃あや名義）'},note:'同名人物頁明列2026年改名和栗ゆゆ，出道作品連結CID為1sdam00135；另以本人改名聲明鏡像核對前後藝名，不以作品日期排序推定。'},
  {id:'54007',url:'https://db.avjoho.com/%E6%9C%88%E4%B9%83%E3%81%82%E3%82%84/',grade:'C',values:{birth_date:'2004-08-15'},note:'人物頁明列2026年月乃あや改名和栗ゆゆ，並由本人舊帳號公開改名聲明鏡像交叉核對；只補原頁明列生日，不用年齡推年。'},
  {id:'53576',url:'https://www.style-1.jp/category/actress/tsukimachiseika/',grade:'A',values:{debut_work:'KUSE-038'},note:'經紀公司同名人物分類頁明載初AV出演，並直接連FANZA識別碼1kuse00038；只取作品識別碼，不搬情節或年齡。'},
  {id:'53772',url:'https://muku.tv/works/detail/MUDR370',grade:'A',values:{debut_work:'MUDR-370'},note:'已實讀正確無垢官方單品頁，同名出演者、DVD品番及出道作品標記一致；先前MOODYZ同路徑為空白軟404，沒有採用。'},
  {id:'54206',url:'https://dahlia-av.jp/works/dldss503/',grade:'A',values:{debut_work:'DLDSS-503'},note:'已實讀官方單品頁，出演女優欄明列石田紗季，頁名明示DEBUT，URL直接對應品番；未把配信日與DVD日期混為一談。'},
  {id:'53874',url:'https://unifi.rp-l.com/hotties/marino-azusa',grade:'C',values:{birth_date:'2003-07-01',height_cm:155,bust_cm:90,waist_cm:60,hip_cm:90,cup:'F'},note:'人物表同列梓まりの日文名及羅馬字；只取逐欄明載的生日與尺寸，不把作品列表第一筆視為出道。'},
  {id:'54201',url:'https://thehotwork.com/hotties/seina-arima',also:'https://www.ldzadm.com/actor/arima-seina',also_fields:['birth_date'],grade:'C',values:{birth_date:'2004-11-30',cup:'E'},note:'兩個公開人物表生日一致；前者罩杯明列E，身高三圍均未公布，不從照片或宣傳年齡推算。'},
  {id:'53986',url:'https://tameikegoro.jp/actress/detail/868963',grade:'A',values:{height_cm:168,waist_cm:64,hip_cm:93,cup:'E'},note:'由同名官方作品MFYD130的出演者連結定位；人物頁胸圍B--，只採明列尺寸。未套用較早同名寫真人物的不同數據。'},
  {id:'53603',url:'https://unifi.rp-l.com/hotties/yua-otoha',grade:'C',values:{birth_date:'2004-01-08',height_cm:158,bust_cm:94,waist_cm:56,hip_cm:86,cup:'G'},note:'公開資料頁同列日文音羽ゆうあ及對應羅馬字；只取公開人物表，不採其年齡推算或最早列表當出道證據。'},
  {id:'53725',url:'https://www.idolnest.com/actress/runa-mura/',grade:'C',also:'https://unifi.rp-l.com/hotties/runa-mura',values:{birth_date:'2005-09-30',height_cm:152,bust_cm:86,waist_cm:55,hip_cm:88,cup:'G'},note:'兩家同名人物表G罩杯一致；保留既有DB的E罩杯另有說法。未把宣傳競賽經歷當身分實證，也不搬宣傳情節。'},
  {id:'53657',url:'https://avsrch.com/actress?production=GG',grade:'C',values:{height_cm:162,bust_cm:82,waist_cm:62,hip_cm:97},note:'列表在詩奈キキ名下直接附T162/B82/W62/H97；未因同音就套用椎名キキ的生日或罩杯。'},
  {id:'53678',url:'https://pub.linx.live/contents/model/6018/',grade:'A',values:{birth_date:'1998-07-28',height_cm:152,bust_cm:86,waist_cm:63,hip_cm:88,cup:'F'},also:'https://bee-studios.net/profile.html?id=576&sch_id=7682',also_fields:['height_cm','bust_cm','waist_cm','hip_cm','cup'],note:'官方部落格PROFILE直接連至此LINX單人頁；月份日期與尺寸逐欄明列，不從年齡倒推。'},
  {id:'53652',url:'https://tameikegoro.jp/actress/detail/866616',grade:'A',values:{height_cm:159,bust_cm:84,waist_cm:61,hip_cm:89,cup:'G'},note:'已重新實讀官方人物頁，新增正確A級資料於原B級之前，保留原來源紀錄；同網站不增加來源家數。'},
  {id:'53995',url:'https://av-e-body.com/actress/detail/867597',grade:'A',values:{height_cm:172,cup:'H'},note:'官方人物頁B/W/H明列--，不推估；身高與罩杯重新實讀後增A，保留原B。'},
  {id:'54118',url:'https://moodyz.com/actress/detail/865090',grade:'A',values:{birth_date:'2004-11-11',height_cm:165,bust_cm:99,waist_cm:59,hip_cm:89,cup:'I'},note:'官方人物頁逐欄明列，新增A級於原B級之前；不是把原B來源刪掉或重算成兩家。'},
  {id:'53984',url:'https://capsule.bz/model/sorakomatsu/',grade:'A',values:{height_cm:160,bust_cm:88,waist_cm:55,hip_cm:90,cup:'G'},note:'官方人物列表直接連此單人頁，重新核同名與尺寸，保留舊列表來源及其等級。G65只取罩杯G，不把下胸圍65當胸圍。'},
  {id:'54077',url:'https://www.styley.site/performer/hiraizumi_kanna/',grade:'A',values:{birth_date:'06-30',height_cm:168},note:'重新實讀官方經紀公司單人頁，只有6月30日及168cm；保留月日，不補出生年。原B紀錄另存未刪。'},
];
const officialDebuts=JSON.parse(fs.readFileSync(`${root}/reports/codex-20261211/next2-I2-b38-official-debut-evidence.json`,'utf8'));
officialDebuts.push(...JSON.parse(fs.readFileSync(`${root}/reports/codex-20261211/next2-I2-b38-official-debut-evidence-more.json`,'utf8')).filter(e=>['53868','54120'].includes(e.id)));
for(const e of officialDebuts.filter(e=>e.status===200&&e.same_actor&&e.has_debut_label&&e.product.some(p=>p.version==='DVD'))){
 rows.push({id:e.id,url:e.source_url,grade:'A',values:{debut_work:e.code},note:'官方單品頁出演者同名，DVD品番與出道標記逐項核對；僅記作品識別碼，不搬宣傳情節或用最早列表推定。'});
}
for(const [id,name,code] of [['53577','小泉玖美','SDNM-538'],['53727','七瀬温','START-511'],['53883','音田絵凛','SDAB-347']]){
 rows.push({id,url:`https://db.avjoho.com/${encodeURIComponent(name)}/`,grade:'C',values:{debut_work:code},note:'同名人物頁含本人姓名與明示出道標記的作品連結；依CID核對識別碼，未把最早排序或串流版v尾碼推成DVD發售日期。官方尚未讀取確認，標為公開整理C級。'});
}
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
fs.writeFileSync(`${root}/reports/codex-20261211/next2-I2-b38-reviewed-fields.json`,JSON.stringify(records,null,2)+'\n');
console.log(records.length);
