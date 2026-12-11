# F33：七篇官方系列未列作品的比較段修補（2026-12-11）

草稿 PR：[F33 #423](https://github.com/yaoshengmarketing-prog/cc18/pull/423)；分支 `codex/next-f-series-batch33-20261211`。只供站主整批審閱，不合併、不上線。本批與另一執行者互斥，只改 CEMD-453、DLDSS-578、DNJR-001、DSJH-022、DSOD-052、FNS-268、FNS-269；每批少於 60 頁。

## 逐頁結果

| 番號 | 官方系列查核 | 改動與正文 CJK 前→後 |
| --- | --- | --- |
| CEMD-453 | [FANZA 配信商品頁](https://video.dmm.co.jp/av/content/?id=cemd00453)既有讀取快照：系列欄未列 | 移除 MADV-646、YMDD-515 同演員跨系列對照；保留人物處境及四段宣傳說法，FAQ 改述同系列資料缺口。925→976 |
| DLDSS-578 | [DAHLIA 官方單作頁](https://dahlia-av.jp/works/dldss578/)本次可讀：未列正式系列；「RELATED WORKS」僅列相關作品 | 移除 DLDSS-537 同演員家庭題材對照及引用；保留嫂嫂、初戀與同住設定。382→458 |
| DNJR-001 | [FANZA 配信商品頁](https://video.dmm.co.jp/av/content/?id=dnjr00001)既有讀取快照：系列欄未列 | 移除 JUY-845、MIKR-135、MFYD-218 等六篇同演員比較及 FAQ 內鏈；保留題材線索與版本資料。992→1040 |
| DSJH-022 | [FANZA 配信商品頁](https://video.dmm.co.jp/av/content/?id=36dsjh00022)既有讀取快照：系列欄未列 | 移除 DLDSS-530、BIJN-290、DOKS-690、NGOD-355／370 的跨系列連結與周邊對照；保留職場身分曝光及非自願題材界線。989→1050 |
| DSOD-052 | [ダスッ！官方單作頁](https://dasdas.jp/works/detail/dsod052)既有讀取快照：系列欄未列 | 移除 ROYD-377／353、HSODA-132 同演員比較；保留戀人償債故事起點及 DVD／配信版本分列。1077→1118 |
| FNS-268 | [faleno 官方單作頁](https://faleno.jp/top/works/fns268/)既有讀取快照：系列欄未列 | 移除 FNS-261 同演員對照、正文延伸連結及資料來源的雙作說法；保留友人家中健身設定。484→622 |
| FNS-269 | [faleno 官方單作頁](https://faleno.jp/top/works/fns269/)既有讀取快照：系列欄未列 | 移除 FNS-233 同演員對照；保留旅行、親屬信任變調與非自願題材提醒。429→552 |

七篇的 `data/official-facts` 均為 `series_status: unlisted`，不是「官方證實沒有系列」。除 DAHLIA 頁本次可直接讀取，其餘外站無法即時重取；使用 repo 已保存、`fetch_status: read` 的單作快照，不宣稱重新讀到。本站暫無雙方官方系列欄能確認的已發布 sibling，因此保留比較段位置並如實寫明目前無可列作品，沒有用同演員、相近題材或品番前綴猜系列。FNS-269 官方標題有「夏休み」，單作標題與來源簡介沒有明寫國小、國中、高校生或未滿 18 歲；未以親屬稱謂推論年齡，也未加入年齡敘述。

FNS-268 的 `seoTitle` 仍提 FNS-261，DLDSS-578 與 FNS-269 的首個 H2 仍是舊比較措辭；依站主標題凍結規則未改。這些標題不等於官方系列證據，正文比較段已明確劃界。若日後要改標題，須走另案核准規則。

## 三遍審閱與五項反向檢查

1. **對照派工：** 僅改七篇比較段、必要的摘要／問答／周邊跨系列句與七份 QA hash；原段落位置、FAQ、來源數字、日期、片長、圖片、首個 H2、`title`／`seoTitle`／`socialTitle` 均保留。未改受保護頁、排除清單、網址、轉址或 noindex。
2. **逐頁通讀：** 七篇各保留本片特有的人物關係與選片取捨；沒有假裝看過影片，沒有補出官方未列的系列或不存在的前後作。DLDSS-578 的官方頁「RELATED WORKS」沒有冒充正式系列。
3. **逐筆核對：** 七份官方快照的番號、`series_status`、來源網址，DAHLIA 即時頁的片名、演員與相關作品欄；CJK 字數逐篇增加；QA `review_sha256` 依 Markdown UTF-8 原始位元組重算。數字和版本資料未改。

反向查錯：①同演員與同片商沒有當作系列；②七篇改後正文 `/works/` 跨作品連結均為 0；③首 H2 與凍結 frontmatter 欄逐字相同；④官方發售日、配信日和分鐘數保留原版本，無新造數值；⑤官方原文明示未成年硬規則及 protected／控制頁逐一檢查，本批沒有觸發旗標。ATID-700 原本已合規、CAWB-046 學生年級待查、DLDSS-546 官方校園線索待查，三篇依互斥指示未動。

## 驗證與待審

`npm run content:validate`：952 篇發布稿，0 blocker；`npm run validate`：完整通過，2627 頁建置、站內連結檢查通過；`npm run lastmod:test`：10/10；`git diff --check`：通過。第一次執行完整驗證因舊 `node_modules` 缺 TypeScript 失敗，`npm ci` 後重跑成功；最後幾句周邊文案改動後再次執行 `content:validate` 與 hash 查核，完整 PR CI 仍須核對最新 head。

審查端須依清單在預覽與上線後，親自為七頁各截手機 390px、桌機 1200px 全頁圖，實際檢查比較段、FAQ、圖片、主要按鈕、目錄與橫向捲動。本 PR 未上線，沒有預覽／正式站截圖或合併後複查結果。F 整體仍未完成：扣除 #410–420、另一執行者 F32 的五篇及本包後，manifest 中仍有其他 `series_unlisted` 頁待逐篇核對；不得為了覆蓋率猜系列。
