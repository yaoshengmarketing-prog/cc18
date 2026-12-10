# F26 同系列比較修補回報（2026-12-11）

草稿 PR：[#415](https://github.com/yaoshengmarketing-prog/cc18/pull/415)；分支 `codex/next-f-series-batch26-20261211`；僅供審查，不合併。本包修改 DLDSS-586、MIMK-267、FPRE-246、MFCI-001、PPPE-451 五篇。

## 逐頁結果

| 番號 | 官方系列來源 | 比較段結果 | 正文 CJK 前→後 |
| --- | --- | --- | --- |
| DLDSS-586 | 本次可直接讀取 [DAHLIA 官方頁](https://dahlia-av.jp/works/dldss586/)，未列系列 | 移除 DLDSS-558 的同演員跨系列敘述與官方連結；保留送文件、丈夫下屬的設定 | 503→519 |
| MIMK-267 | 本次可直接讀取 [MOODYZ 官方頁](https://moodyz.com/works/detail/MIMK267)，系列「カラミざかり」 | 無可核實同系列站內 sibling；移除 MIDA-837 同演員對照及官方連結 | 414→422 |
| FPRE-246 | 本次可直接讀取 [Fitch 官方頁](https://fitch-av.com/works/detail/FPRE246)，系列欄空白 | 移除 MANX-034、JUNY-160 跨系列推薦；保留古宅與七日夏末的來源設定 | 754→782 |
| MFCI-001 | 既有 [FANZA 配信頁](https://video.dmm.co.jp/av/content/?id=mfci001) 快照，系列未列 | 移除 IPZZ-960、HUNTC-568 題材相似但非同系列連結 | 542→595 |
| PPPE-451 | 既有 [OPPAI 官方頁](https://oppai-av.com/works/detail/PPPE451) 快照，系列為本作情節長題名 | 移除 PPPE-449、PRED-899 跨系列推薦；保留非自願題材界線 | 772→827 |

DAHLIA、MOODYZ、Fitch 官網本次可讀；FANZA 與 OPPAI 商品頁本次未重新取得，以 repo 內已核對的 `data/official-facts` 快照為準。五頁皆未找到能由官方系列原文與片商資料確認的已發布站內 sibling。PPPE-451 來源只稱「同級生」，沒有明列高校生、未成年或年齡；本包不自行推定身分，並保留題材風險說明。

## 三遍差異與五項反向檢查

1. 派工差異：只改比較段與直接連動的簡介／編輯角度／QA，保留原段落、首 H2、FAQ、圖片、來源日期、官方版本片長、原題、URL 與索引狀態。
2. 逐篇通讀：DLDSS-586 聚焦送件與舊識；MIMK-267 聚焦同學會邀請；FPRE-246 聚焦古宅相遇；MFCI-001 聚焦節日變裝；PPPE-451 聚焦伴侶危機與非自願題材。各頁皆未補寫影片觀察或人物結局。
3. 逐項核對：官方系列欄、原跨作品連結與已發布 sibling 逐頁比對；QA `review_sha256` 依改後 Markdown 原始位元組重算。

反向檢查：①同演員、同片商及網站的「相關作品」不當成同系列；②相近番號、共同標籤與長題名不推成前後作；③比較段無非同系列作品連結；④五頁正文 CJK 增加、段落未刪；⑤原發售日、來源檔日期及片長未混版。未碰受保護頁、控制組、排除清單、轉址或下架。

## 驗證與待審

`npm run content:validate`：950 已發布、952 總頁、0 blocker；`git diff --check` 通過。完整 `npm run validate` 通過（建置後內部壞鏈 0）；`lastmod:test` 10/10 通過；PR CI 待填。未合併。

審查端須在預覽及上線後，以手機 390px、桌機 1200px 各截全頁並查看五頁比較段、目錄、主要按鈕、圖片、外連與橫向捲動。本站尚未上線，無正式站截圖路徑。
