# I2 第 34 批人物資料續補（PR #377）

本批核對 30 位的 50 個待補欄位，共為 26 位補入 41 個空欄，另補足若月萌亞的生日年份，合計 42 筆清單紀錄。現有 9 位各缺 1 格。完整值、來源和日期見 [added-fields.json](next2-I2-batch34-added-fields.json)。

## 初輪 11 格與來源

| 人物（ID） | 新增資料 | 來源與取捨 |
| --- | --- | --- |
| 天月杏（28163） | 生日 2000-07-19 | Gravidia 出版人物頁和兩份搜尋索引支持，7 月 18 日、7 月 20 日各保留一筆異說。既有胸圍保留。 [Gravidia](https://gravidia.jp/model/1760/) |
| 淺見芹（2826） | 腰圍 65 cm、罩杯 F | 各有 3 家支持，63 cm 和 G 各保留兩家，其中 FindHerAV 僅見搜尋索引。Unifi 本輪無法直讀，未列入家數。 [Oshiseku](https://oshiseku.com/actress_50on_あ/)、[DLC Price 搜尋索引](https://dlcprice.com/fanza/av/actress/?page=9&sort=waist_big)、[AI for AV 人物文字欄](https://ai-for-av.com/actress/1026096)、[AVJOHO](https://db.avjoho.com/浅見せり/)、[FindHerAV 搜尋索引](https://findherav.com/actress/seri-asami) |
| 戶川奈美（28729） | 生日 1993-11-30 | 兩份單值人物頁支持。7 月 7 日保留五筆來源。日文同名資料庫明列單一日期，另有三家同頁並列兩個日期及一家維基衍生資料。主值仍有兩家單值資料支持。 [Khitcs](https://khitcs.com/nakano_mako/)、[ReleaseIndex](https://releaseindex.app/performer/mako-nakano)、[AVJOHO 日文頁](https://db.avjoho.com/戸川なみ/) |
| 小野寺舞（28151） | 生日 2002-03-01 | 資料庫題名符合站內署名。三筆身分相符的資料庫候選中，只有此格有新值。 [AVJOHO](https://db.avjoho.com/小野寺舞/) |
| 天使萌（2794） | SNIS-190，DVD／Blu-ray 發售 2014-07-07 | 片商頁標為出道。DVD 品番 SNIS190，Blu-ray 品番 9SNIS190。 [S1](https://s1s1s1.com/works/detail/SNIS190?page_from=actress&sys_code=21613) |
| 五條戀（28815） | SSIS-928，DVD／Blu-ray 發售 2023-10-24 | 片商明列出道，採品番和發售版本。 [S1](https://s1s1s1.com/works/detail/SSIS928) |
| 櫻若菜（28380） | FIRST IMPRESSION 159／IPZZ-071，DVD／Blu-ray 發售 2023-06-13 | 片商頁有出道標籤、署名和版本。DVD 品番 IPZZ071，Blu-ray 品番 9IPZZ071。 [IDEA POCKET](https://ideapocket.com/works/detail/IPZZ071) |
| 結月莉亞（28406） | SSIS-779，DVD／Blu-ray 發售 2023-06-27 | 片商頁有出道標籤、署名和版本。DVD 品番 SSIS779，Blu-ray 品番 9SSIS779。 [S1](https://s1s1s1.com/works/detail/SSIS779) |
| 三葉千春（27894） | FSDSS-526，DVD 發售 2022-10-06 | 公開報導的搜尋索引另列一般配信 2022-09-28，FALENO 官方公告另列搶先配信 2022-09-14。片商商品頁本輪未能直讀。 [AVNO1 搜尋索引](https://avno1tw.com/archives/18750)、[FALENO 官方公告](https://www.youtube.com/watch?v=YJOc6lgYpj8) |
| 安堂春乃（28474） | 本人公開的出道作標題，VENUS，2023-07 | 本人 2023-12-21 的公開部落格文章列出標題及月份。品番、發售版本與確切日期尚待核對。 [本人部落格](https://andoharuno.blog.jp/)、[LINX](https://pub.linx.live/contents/model/5402/) |

42 筆清單紀錄均有核對日 2026-12-11、網址及等級。依 [資料收集規矩](../../docs/ops/data-collection-rules.md)，片商官方商品頁屬 A 級。本節天使萌、五條戀、櫻若菜、結月莉亞的 4 筆出道作，以及下節另 4 筆片商官方出道作，均已校正為 A 級。出版方與第三方資料沿用各筆既有等級。

42 筆主來源中，20 筆存有 `read_status: direct`，4 筆存有 `read_status: search_index_only`，18 筆未填該欄。前輪留存的 HTTP 紀錄、來源註記及搜尋索引證據照原樣保留。本次校正僅使用存檔，未重新讀取外部網站，也未補寫無存檔支持的讀取狀態。

## 日文藝名核對與續補

有最新直接證據的欄位優先採該來源。以 3.1 秒間隔取得 19 筆 HTTP 紀錄，其中 18 筆的 H1 藝名符合查詢。秋元さちか請求轉至香坂たえ，因此排除該頁全部欄位，其生日另有獨立公開資料。出道作採明標的標題或品番，保留日期精度與版本限制。

| 人物（ID） | 欄位 | 新增值 | 核對日 | 等級 | 主來源 |
| --- | --- | --- | --- | --- | --- |
| 木村玲衣（28721） | 出道作 | Madonna出道作 JUQ-395（DVD／Blu-ray，2023-09-26） | 2026-12-11 | A | [madonna-av.com](https://madonna-av.com/works/detail/JUQ395) |
| 長濱蜜璃（29066） | 出道作 | FIRST IMPRESSION 166 輝美 SHINE BEAUTY（IPZZ-214；DVD／Blu-ray，2024-01-09） | 2026-12-11 | A | [ideapocket.com](https://ideapocket.com/works/detail/IPZZ214) |
| 菊池春（28895） | 出道作 | MOODYZ出道作 MIDV-541（DVD／Blu-ray，2023-11-21） | 2026-12-11 | A | [moodyz.com](https://moodyz.com/works/detail/MIDV541) |
| 二羽紗愛（29224） | 出道作 | MOODYZ出道作 MIDV-647（DVD／Blu-ray，2024-03-05） | 2026-12-11 | A | [moodyz.com](https://moodyz.com/works/detail/MIDV647) |
| 湊羽琉（28724） | 出道作 | S1出道作 SSIS-889（DVD，2023-09-26；みなと羽琉名義） | 2026-12-11 | C | [shukanoshi.com](https://shukanoshi.com/performers/minato-haru/) |
| 瀧本雫葉（28989） | 出道作 | プレステージ專屬出道作 GNI-002（公開商品發行日2023-11-24，版本未核） | 2026-12-11 | C | [搜尋索引](https://av-deep-guide.com/takimoto-shizuha-debut/) |
| 菊池春（28895） | 生日 | 2003-05-30 | 2026-12-11 | C | [db.avjoho.com](https://db.avjoho.com/菊池はる/) |
| 宇佐美翠（29273） | 身高 | 167 | 2026-12-11 | C | [db.avjoho.com](https://db.avjoho.com/宇佐美すい/) |
| 宇佐美翠（29273） | 胸圍 | 100 | 2026-12-11 | C | [db.avjoho.com](https://db.avjoho.com/宇佐美すい/) |
| 宇佐美翠（29273） | 腰圍 | 68 | 2026-12-11 | C | [db.avjoho.com](https://db.avjoho.com/宇佐美すい/) |
| 宇佐美翠（29273） | 臀圍 | 95 | 2026-12-11 | C | [db.avjoho.com](https://db.avjoho.com/宇佐美すい/) |
| 宇佐美翠（29273） | 罩杯 | H | 2026-12-11 | C | [db.avjoho.com](https://db.avjoho.com/宇佐美すい/) |
| 宇佐美翠（29273） | 出道作 | 溜池ゴロー出道作 MEYD-899（公開出道日2024-03-19，販售版本未核） | 2026-12-11 | C | [db.avjoho.com](https://db.avjoho.com/宇佐美すい/) |
| 桐香優里（28280） | 出道作 | 桐山結羽 AV DEBUT（KMHR-001；公開履歷出道月份2017-06，販售版本未核） | 2026-12-11 | C | [db.avjoho.com](https://db.avjoho.com/桐香ゆうり/) |
| 雨宮響（29079） | 出道作 | E-BODY出道作 EBWH-052（公開出道日2024-01-23，販售版本未核） | 2026-12-11 | C | [db.avjoho.com](https://db.avjoho.com/雨宮ひびき/) |
| 足立友梨（29278） | 出道作 | 足立友梨 AV DEBUT（SDNM-436；公開出道日2024-04-11，販售版本未核） | 2026-12-11 | C | [db.avjoho.com](https://db.avjoho.com/足立友梨/) |
| 天使萌（2794） | 罩杯 | D | 2026-12-11 | C | [db.avjoho.com](https://db.avjoho.com/天使もえ/) |
| 若月萌亞（28685） | 生日 | 2002-12-10（原資料僅有月日） | 2026-12-11 | C | [unifi.rp-l.com](https://unifi.rp-l.com/hotties/moa-wakatsuki) |
| 若月萌亞（28685） | 胸圍 | 84 | 2026-12-11 | C | [db.avjoho.com](https://db.avjoho.com/若月もあ/) |
| 若月萌亞（28685） | 腰圍 | 65 | 2026-12-11 | C | [db.avjoho.com](https://db.avjoho.com/若月もあ/) |
| 若月萌亞（28685） | 臀圍 | 84 | 2026-12-11 | C | [db.avjoho.com](https://db.avjoho.com/若月もあ/) |
| 若月萌亞（28685） | 罩杯 | D | 2026-12-11 | C | [db.avjoho.com](https://db.avjoho.com/若月もあ/) |
| 若月萌亞（28685） | 出道作 | 本中出道作 HMN-449（公開發行日2023-09-19；販售版本未核） | 2026-12-11 | C | [blsgo.com](https://www.blsgo.com/actress/857) |
| 小野寺舞（28151） | 出道作 | SDJS-180（公開履歷列出道作；2023年3月，版本/確切日未核） | 2026-12-11 | C | [搜尋索引](https://anshin-page.com/actress/m8aed8671/) |
| 鈴之家鈴（28113） | 出道作 | 新人 プレステージ専属デビュー 鈴の家りん（番號與日期版本未核） | 2026-12-11 | C | [shiroutowiki.work](https://shiroutowiki.work/fanza-amateur/pai071/) |
| 秋元幸香（29065） | 生日 | 1993-09-20 | 2026-12-11 | C | [搜尋索引](https://www.faacd.com/details/349141) |
| 森彩美（28977） | 出道作 | FALENO 出道作 FSDSS-718（公開出道日 2024-01-11，販售版本未核） | 2026-12-11 | C | [db.avjoho.com](https://db.avjoho.com/森あやみ/) |

- 宇佐美翠的腰圍 68 cm 與 59 cm 各有一站，採同藝名、明列出道資料且有直接尺寸表的資料庫為主；59 cm 保留異說。胸圍 100 cm、臀圍 95 cm 各有兩站同值。 [AVJOHO](https://db.avjoho.com/宇佐美すい/)、[Oshidols](https://oshidols.com/ja/usami-sui)
- 若月萌亞的完整生日採三站一致的 2002-12-10，2003-03-30 保留異說。Styley 原有 12-10 保留為獨立來源紀錄，只支持月日。現有版型會把這筆精度較低的日期一併顯示於「又譯／另有說法」。 [Unifi](https://unifi.rp-l.com/hotties/moa-wakatsuki)、[BLSGO](https://www.blsgo.com/actress/857)、[LDZDL](https://www.ldzdl.com/idol/wakatuki-moa)、[AVJOHO](https://db.avjoho.com/若月もあ/)、[Styley](https://www.styley.site/performer/wakatsuki_moa/)
- 森彩美的資料庫藝名與本站片商署名一致。FSDSS-718 的出道標籤、品番與 2024-01-11 均有紀錄，未核到販售版本。保留經紀公司的生日與身高。 [AVJOHO](https://db.avjoho.com/森あやみ/)、[C-more](https://cmore.jp/recruit/model-mori.html)
- 鈴之家鈴的來源人物欄明列出道作標題，頁面網址上的 PAI071 屬該頁收錄作品。出道作品番號、日期與版本仍待查。 [Shiroutowiki](https://shiroutowiki.work/fanza-amateur/pai071/)
- 湊羽琉的 SSIS-889 使用公開履歷的 DVD 記載，S1 商品頁本輪未能直讀。瀧本雫葉的 2023-11-24 商品日與 2023-11-16 MGS 配信日分開保存。 [週刊推し](https://shukanoshi.com/performers/minato-haru/)、[AV Deep Guide](https://av-deep-guide.com/minami-haru-debut/)、[瀧本雫葉公開履歷搜尋索引](https://av-deep-guide.com/takimoto-shizuha-debut/)

## 首次出道標籤與版本補核

| 人物 | 出道作 | 核對日與等級 | 證據 |
| --- | --- | --- | --- |
| 天月杏（28163） | 新人 星なこ AVデビュー，公開履歷發行日 2020-09-11 | 2026-12-11，C | 傳記明列星なこ名義的 Million 首作，另記 2023 年天月あず復出。品番及販售版本尚待核。 [公開傳記](https://ja.chon-mage.com/blog/amatsuki-azu/) |
| 淺見芹（2826） | SGA-009，公開履歷出道日期 2014-07-19 | 2026-12-11，C | 同名人物頁列 2014 年 Prestige 出道，原始作品連結明標出道且對應 SGA-009。Taxiu 搜尋索引另列發行日 2014-07-17。兩天的日期口徑及販售版本尚待核。 [AVJOHO](https://db.avjoho.com/浅見せり/)、[Taxiu 搜尋索引](https://www.taxiu.net/people/asami-seri/plates) |
| 祈山愛（29289） | HND-627，綾瀬さくら名義，公開出道日 2019-02-25 | 2026-12-11，C | 原始作品表有文字為「デビュー」、CID 為 hnd00627 的連結。該藝名的公開自介提到同一天由本中出道。片商商品頁本次未能讀取，販售版本尚待核。 [AVJOHO](https://db.avjoho.com/祈山愛/)、[公開自介搜尋索引](https://peing.net/en/sakura_ayase_) |

淺見芹另保留腰圍 61 cm 的異說。Taxiu 搜尋索引列同名及 152 cm、B88／F、H91。腰圍來源家數為 65 cm 三家、63 cm 兩家、61 cm 一家，主值及罩杯紀錄維持原樣。 [Taxiu 搜尋索引](https://www.taxiu.net/people/asami-seri/plates)

## 斉藤帆夏出道作與戶川奈美生日異說

- 斉藤帆夏的日文人物頁回傳 HTTP 200，頁首藝名相符，出道欄列 2023-11-09。作品表明標「斉藤帆夏 AV DEBUT」，連結 CID 為 1stars00945，補入 SOD 出道作 STARS-945。來源 C 級，直接讀取，查核日 2026-12-11。日期依資料庫標作公開出道日，販售版本待核。 [AVJOHO](https://db.avjoho.com/斉藤帆夏/)
- 戸川なみ日文頁回傳 HTTP 200，直接列 1993-07-07。已追加為第五筆異說來源，核對日 2026-12-11、C 級。1993-11-30 仍有兩家單值來源，1993-07-07 有一家單值來源。原三筆同頁衝突及一筆維基衍生資料保留於異說。前台按日期合併相同異說，因此新增來源後可見漢字數相同。 [AVJOHO 戸川なみ](https://db.avjoho.com/戸川なみ/)、[Khitcs](https://khitcs.com/nakano_mako/)、[ReleaseIndex](https://releaseindex.app/performer/mako-nakano)

## 既有片商人物資料分級校正

4 位共 21 筆。每欄在原 B 級紀錄前補列相同值、網址與核對日（2026-12-11）的 A 級紀錄。每欄仍來自同一家來源。此節 21 筆分級校正另列，補空欄與精度統計維持 41 格及 1 筆。

| 人物（ID） | 筆數 | 校正欄位與原值 | 原來源 |
| --- | ---: | --- | --- |
| 天使萌（2794） | 5 | 生日 1994-07-10、身高 155 cm、胸圍 84 cm、腰圍 57 cm、臀圍 82 cm | [S1](https://s1s1s1.com/actress/detail/18082) |
| 木村玲衣（28721） | 5 | 身高 165 cm、胸圍 101 cm、腰圍 61 cm、臀圍 92 cm、罩杯 H | [Madonna](https://madonna-av.com/actress/detail/833938) |
| 湊羽琉（28724） | 6 | 生日 1996-06-09、身高 175 cm、胸圍 108 cm、腰圍 62 cm、臀圍 91 cm、罩杯 K | [S1](https://s1s1s1.com/actress/detail/851017) |
| 二羽紗愛（29224） | 5 | 身高 164 cm、胸圍 110 cm、腰圍 63 cm、臀圍 88 cm、罩杯 K | [Madonna](https://madonna-av.com/actress/detail/836640) |

人物資料驗證限 S1 與 Madonna 的已知官方主機及 `/actress/detail/<數字 ID>` 人物頁路徑。上述片商的商品頁仍可作出道作來源，人物生日及尺寸的 A 級驗證會拒絕商品頁、相似網域及未列入的子網域。

## 仍缺 9 格（9 位）

六位缺出道作，三位缺生日。安堂春乃、鈴之家鈴與天月杏已補出道作標題，品番仍待核。

| 人物（ID） | 缺欄 | 查核結果及站點 |
| --- | --- | --- |
| 木村玲衣（28721） | 生日 | 兩個人物頁均未列生日。宣傳年齡未用來推算。 [madonna-av.com](https://madonna-av.com/actress/detail/833938)、[AVJOHO 日文頁](https://db.avjoho.com/%E6%9C%A8%E6%9D%91%E7%8E%B2%E8%A1%A3/) |
| 戶川奈美（28729） | 出道作 | 戸川なみ日文頁回傳 HTTP 200，人物履歷列多個年份，作品表無明確歷史首作標籤。中野真子日文頁回傳 HTTP 404。 [AVJOHO 戸川なみ](https://db.avjoho.com/戸川なみ/)、[AVJOHO 中野真子](https://db.avjoho.com/中野真子/)、[RedDragon](https://r-dragon.jp/casts/40593/)、[ReleaseIndex](https://releaseindex.app/performer/mako-nakano)、[Khitcs](https://khitcs.com/nakano_mako/) |
| あやせ舞菜（28941） | 出道作 | 資料庫同頁列改名、別名及 2022 年活動，336DTT-100 的出道文字不足以確定是歷史首作。 [pub.linx.live](https://pub.linx.live/contents/model/5840/)、[AVJOHO 日文頁](https://db.avjoho.com/%E3%81%82%E3%82%84%E3%81%9B%E8%88%9E%E8%8F%9C/) |
| 秋元幸香（29065） | 出道作 | 日文資料庫請求轉到香坂たえ，頁首與秋元さちか不符。獨立公開履歷搜尋索引只採其生日，仍缺首作。 [apps-event.com](https://apps-event.com/models/detail/727)、[AVJOHO 轉址](https://db.avjoho.com/%E7%A7%8B%E5%85%83%E3%81%95%E3%81%A1%E3%81%8B/)、[FAACD 搜尋索引](https://www.faacd.com/details/349141) |
| 天美芽愛（29108） | 出道作 | 日文資料庫只列出道年，沒有明標可核對的作品。 [official.nax-pro.com](https://official.nax-pro.com/model/14253)、[AVJOHO 日文頁](https://db.avjoho.com/%E5%A4%A9%E7%BE%8E%E3%82%81%E3%81%82/) |
| 音羽美鈴（29181） | 出道作 | 日文資料庫列多筆名義紀錄，沒有明標首作。 [mines-pro.jp](https://mines-pro.jp/model/10918/)、[AVJOHO 日文頁](https://db.avjoho.com/%E9%9F%B3%E7%BE%BD%E7%BE%8E%E9%88%B4/) |
| 二羽紗愛（29224） | 生日 | 片商及日文資料庫人物頁均未列生日。 [madonna-av.com](https://madonna-av.com/actress/detail/836640)、[AVJOHO 日文頁](https://db.avjoho.com/%E4%BA%8C%E7%BE%BD%E7%B4%97%E6%84%9B/) |
| 宇佐美翠（29273） | 生日 | 日文資料庫生日欄為空，Oshidols 的本輪證據僅支持三圍。avprofiles 有未填的模板欄位與範例值。 [AVJOHO 日文頁](https://db.avjoho.com/%E5%AE%87%E4%BD%90%E7%BE%8E%E3%81%99%E3%81%84/)、[Oshidols](https://oshidols.com/ja/usami-sui) |
| 橘内ひなた（29318） | 出道作 | 日文資料庫有 2009 年及 2023 年別名紀錄，VEO-075 的出道標籤不足以認定本人首作。 [pub.linx.live](https://pub.linx.live/contents/model/5429/)、[AVJOHO 日文頁](https://db.avjoho.com/%E6%A9%98%E5%86%85%E3%81%B2%E3%81%AA%E3%81%9F/) |

## 三遍檢查與五項反查

1. 對照工作單。核對 30 位名單及此次分級差異。本次差異限第 34 批人物資料、報告、來源驗證與測試。作品正文、標題、名稱映射、網址、收錄設定和排程均保留。未改本批以外或受保護作品。
2. 通讀前端資料函式產生的公開演藝資料。核對欄名、出道日期精度、來源標示、註記與異說。每頁的完整畫面由審查端驗收。
3. 逐筆核對本次涉及的來源等級、值、網址與核對日。讀取狀態沿用前輪存檔，包括 19 筆日文查詢及末輪 3 筆 HTTP 回應。

- 身分與轉址。排除香坂たえ頁數值，森彩美與宇佐美翠用既有官方作品署名核對。
- 衝突與家數。宇佐美腰圍各一站，胸、臀圍各兩站。若月生日三站列完整主值，Styley 月日留存且未計入三站。淺見腰圍仍是 65 cm 三站、63 cm 兩站、61 cm 一站。戶川生日的單值來源為 11 月 30 日兩站、7 月 7 日一站。
- 版本與等級。8 筆片商官方出道作均為 A，原版本與日期照錄。斉藤帆夏的 2023-11-09 是資料庫所列公開出道日，販售版本待核。主來源的讀取狀態按存檔覆蓋範圍如實記載。
- 首作與別名。核對天月 2020 年名義、淺見 2014 年 Prestige 出道、祈山 2019 年綾瀬さくら名義。橘内ひなた、あやせ舞菜的首作維持空欄。
- 原值及報告。42 筆更新仍涵蓋 41 個空欄與 1 筆生日精度，剩 9 格。逐筆保留 136 筆原始來源紀錄。另核對 21 筆同源分級校正，來源家數與異說顯示維持原值。

## 每頁可見漢字數

計算公開演藝資料區可見的欄名、欄值、來源標示、註記及異說，包含區塊標題和說明。網址、提示泡泡及其他頁面區塊不計。main 使用本機 origin/main（c3fed4c3），校正前採 PR 提交 44900958，全頁畫面待實測。

9 頁的差值來自來源標示由「網路公開資料整理」改為「官方資料」。30 頁的區塊漢字數均高於 main。

| 人物（ID） | main | 初輪後 | 第三輪前 | 校正前 | 新版 | 本輪差值 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 三葉千春（27894） | 0 | 157 | 157 | 157 | 157 | +0 |
| 天使萌（2794） | 0 | 129 | 159 | 159 | 143 | -16 |
| 鈴之家鈴（28113） | 0 | 96 | 166 | 166 | 166 | +0 |
| 小野寺舞（28151） | 0 | 112 | 175 | 175 | 175 | +0 |
| 天月杏（28163） | 0 | 155 | 155 | 219 | 219 | +0 |
| 淺見芹（2826） | 0 | 188 | 188 | 274 | 274 | +0 |
| 桐香優里（28280） | 0 | 96 | 157 | 157 | 157 | +0 |
| 櫻若菜（28380） | 0 | 154 | 154 | 154 | 150 | -4 |
| 結月莉亞（28406） | 0 | 124 | 124 | 124 | 120 | -4 |
| 安堂春乃（28474） | 0 | 142 | 142 | 142 | 142 | +0 |
| 若月萌亞（28685） | 0 | 89 | 226 | 226 | 226 | +0 |
| 木村玲衣（28721） | 0 | 98 | 126 | 126 | 110 | -16 |
| 湊羽琉（28724） | 0 | 112 | 160 | 160 | 144 | -16 |
| 戶川奈美（28729） | 0 | 157 | 157 | 157 | 157 | +0 |
| 斉藤帆夏（28779） | 0 | 96 | 96 | 150 | 150 | +0 |
| 五條戀（28815） | 0 | 129 | 129 | 129 | 125 | -4 |
| 菊池春（28895） | 0 | 98 | 157 | 157 | 153 | -4 |
| あやせ舞菜（28941） | 0 | 96 | 96 | 96 | 96 | +0 |
| 森彩美（28977） | 0 | 96 | 150 | 150 | 150 | +0 |
| 瀧本雫葉（28989） | 0 | 96 | 164 | 164 | 164 | +0 |
| 秋元幸香（29065） | 0 | 98 | 128 | 128 | 128 | +0 |
| 長濱蜜璃（29066） | 0 | 96 | 125 | 125 | 121 | -4 |
| 雨宮響（29079） | 0 | 96 | 147 | 147 | 147 | +0 |
| 天美芽愛（29108） | 0 | 96 | 96 | 96 | 96 | +0 |
| 音羽美鈴（29181） | 0 | 96 | 96 | 96 | 96 | +0 |
| 二羽紗愛（29224） | 0 | 98 | 126 | 126 | 110 | -16 |
| 宇佐美翠（29273） | 0 | 0 | 182 | 182 | 182 | +0 |
| 足立友梨（29278） | 0 | 100 | 147 | 147 | 147 | +0 |
| 祈山愛（29289） | 0 | 96 | 96 | 168 | 168 | +0 |
| 橘内ひなた（29318） | 0 | 96 | 96 | 96 | 96 | +0 |

## 驗證與畫面交接

- 前輪全量資料模型與唯讀稽核通過。`npm run data:test` 通過 67 項，`npm run source:test` 通過 42 項，`git diff --check` 通過。
- 前版提交（`44900958`）完整 `npm run validate` 已通過（含 build 與 postbuild），`npm run lastmod:test` 10/10。此次分級校正的資料模型、研究匯入、前端人物資料 26 項重點測試及 `git diff --check` 通過。主控已對分級校正版執行完整 `npm run validate`（含 build/postbuild）exit 0、`npm run lastmod:test` 10/10、`git diff --check` 通過。CI 待本次提交驗證。
- 預覽由審查端在 `/actresses/cc18-tv-actor-28685/`、`/actresses/cc18-tv-actor-29273/` 核對異說，在 `/actresses/cc18-tv-actor-28113/`、`/actresses/cc18-tv-actor-28474/`、`/actresses/cc18-tv-actor-28977/` 核對出道資料。本輪再核對 `/actresses/cc18-tv-actor-28163/`、`/actresses/cc18-tv-actor-2826/`、`/actresses/cc18-tv-actor-29289/` 的出道及腰圍證據。再核對 `/actresses/cc18-tv-actor-28779/` 的出道日及販售版本註記。前輪異說及版本亦可抽查 `/actresses/cc18-tv-actor-2826/`、`/actresses/cc18-tv-actor-28729/`、`/actresses/cc18-tv-actor-27894/`。
- 審查端以手機 390 與桌機 1200 擷取全頁，確認長註記換行、異說無裁切、圖片及選單正常，並實點主要按鈕、目錄與來源連結。預覽及上線截圖路徑待填，正式站部署後按同一清單複查最新版。
- 分級校正優先抽查 `/actresses/cc18-tv-actor-2794/`、`/actresses/cc18-tv-actor-28721/`、`/actresses/cc18-tv-actor-28724/`、`/actresses/cc18-tv-actor-29224/`，核對「官方資料」標示、三圍共同來源與異說。前兩項檢查另可抽查五條戀、櫻若菜、結月莉亞、長濱蜜璃及菊池春的出道作。
