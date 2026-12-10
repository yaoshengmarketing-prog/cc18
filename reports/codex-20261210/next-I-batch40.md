# I：女優缺欄第 40 批首輪回報

- 狀態：部分完成，草稿 PR #394（https://github.com/yaoshengmarketing-prog/cc18/pull/394）；以第 24 批 `facts.cup` 契約分支為基底，依賴 PR #372；未合併、未上線。
- 28 人已逐一反查 `data/search-index-v1.json` 的人物 ID 與原始姓名。本輪 15 人、60 格，各格均附來源網址；其餘 13 人仍待核對。
- 已填：奏たまき 6 格（Y's 事務所）、今井なつめ 1 格（Y's 事務所）、南えな 1 格（ACT 事務所）、夏目琴理 6 格（E-BODY 片商）、鈴村愛里 6 格（NAX 事務所）、風間由美 6 格（本人官方站）、仲村美羽 5 格（T-Powers 事務所）、夢乃愛華 5 格（MOODYZ 片商）、白石茉莉奈 5 格（ATTACKERS 片商）。
- 再補：桐谷エマ 5 格（[公開資料](https://findherav.com/actress/ema-kiritani)）、喜多美あいり罩杯 1 格（[公開資料](https://avsrch.com/actress?production=%E3%82%AC%E3%83%BC%E3%83%AB%E3%83%BC%E3%83%AB%E3%83%97%E3%83%AD)）、大原伶菜 2 格（[公開資料一](https://voice-avi.com/ohara-reina/)、[二](https://sokushiko.com/ohara-reina/)）、西条ありさ 5 格（[公開資料](https://www.dbjav.com/vi/actress/arisa-saijo)）、橫山夏希 4 格（[公開資料](https://findherav.com/actress/natsuki-yokoyama)）。非官方欄位均標 C、「網路公開資料整理」及一致家數。
- 渡会日菜 2 格：[XCITY 新人頁](https://xcity.jp/idol/newface/?id=7719)直接稱 SDNM-565 為出道作；[商品頁](https://xcity.jp/avod/detail/?id=214269)列片商品番 SDNM-565、發售日 2026-12-03，與站內作品 ID 一致。`debut` 欄採這個發售日，並於事實註記；不可解讀為首次配信日。
- 身分交叉核對：站內鈴村愛里所連 ABF-389，外部作品索引標為「鈴村あいり」，與 NAX 個人頁相符；站內風間由美所連 JUR-850，外部作品索引標為「風間ゆみ」，與本人官方站相符；站內仲村美羽所連 SNOS-447，外部作品索引標為「仲村みう」，與 T-Powers 個人頁相符。僅補同一站內人物 ID 的事實，未變更原始姓名、未合併人物頁。
- 夢乃愛華的出生日期有衝突：[MOODYZ 個人頁](https://moodyz.com/actress/detail/704203)列 1994-08-26，[J:COM 舊節目資料](https://jvod.myjcom.jp/contents/pdf/svod_MONDO01.pdf)列 1987-12-25；依本批「衝突留空」要求不填生日。其餘身高與三圍以片商個人頁直接核對。白石茉莉奈的生日尚缺具完整年份的官方頁，也留空。
- 橫山夏希的腰圍有[65 cm](https://findherav.com/actress/natsuki-yokoyama)與[63 cm](https://tktktkooo.livedoor.blog/archives/1079451600.html)兩種說法；依本批衝突留空要求，腰圍不填。喜多美あいり的其他三圍資料互相矛盾或尚未公布，也不填。橫山夏希的站內原名用「橫」、作品外部索引用「横」，[CLOT-043 作品](https://avsagashi.com/label/%E3%82%AF%E3%83%AD%E3%83%BC%E3%82%BA/)佐證同一出演名，未改站內姓名。
- 待查 13 人：星乃菜穂、永塚紗耶、香椎もか、樹ノ宮怜衣、神楽ゆら、沢城美優、國元優華、竹谷瑠花、愛、高瀨里奈、梨音、阿當真子、篠田優。未查得可核對資料的欄位保持空白。

## 交付前自查

1. 對照工作單：只新增本批人物補欄 JSON，未改頁面、原始姓名、既有來源或其他人物。
2. 逐檔重讀：15 個 JSON 的 ID、欄位和值型別已核對；各檔只載有來源資料。
3. 逐筆核對：60 格均有完整 HTTPS 來源 URL；各來源直接載明相應生日、身高、三圍或出道作品。E-BODY、MOODYZ、ATTACKERS 與個人站依資料契約標 B；非官方來源依規標 C；未把衝突資料塞入正值。
4. 反向查錯五處：人物 ID 對索引、漢字／假名名稱與作品交叉核對、生日日期格式、三圍順序、罩杯字母，逐一檢查。
5. 自動檢查：`npm run data:audit` 通過（913 作品／514 人）；28 人 ID 反查與 15 檔 60 格網址檢查通過；`git diff --cached --check` 於提交前執行。
6. 畫面與上線後檢查：審查端須於預覽與合併部署後，對相應人物頁做手機 390 與桌機 1200 全頁截圖並親自檢視；目前未合併，沒有正式站複查。

本首輪 PR 不代表 28 人全部補齊；除渡会日菜外，其餘人物尚未提供可核的出道作番號與日期。
