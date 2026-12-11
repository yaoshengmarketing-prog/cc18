# F23 同系列比較修補回報（2026-12-11）

草稿 PR：[#412](https://github.com/yaoshengmarketing-prog/cc18/pull/412)；分支 `codex/next-f-series-batch23-20261211`；僅供審查，不合併。本包修改 FJIN-173、ROYD-348、ROYD-362、SDJS-390、SNOS-290 五篇。

## 逐頁結果

| 番號 | 官方系列依據 | 比較段結果 | 正文 CJK 前→後 |
| --- | --- | --- | --- |
| FJIN-173 | 既有 [FANZA DVD 頁](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=fjin173/) 快照 | 無可核實同系列站內頁；移除 AVSA-456、FJIN-170／171 跨系列連結，保留婚姻協商設定 | 823→846 |
| ROYD-348 | 既有 [FANZA DVD 頁](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=royd348/) 快照，系列「イチャラブご奉仕」 | 無 sibling；移除 DSOD-081、ROYD-363、ROYD-362 的跨系列對照 | 857→919 |
| ROYD-362 | 既有 [FANZA DVD 頁](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=royd362/) 快照 | 無 sibling；移除 EKDV-826、ROYD-348 的跨系列推薦 | 793→840 |
| SDJS-390 | 既有 [FANZA DVD 頁](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=1sdjs390/) 快照，系列「SOD女子社員」 | 無可核實 sibling；移除 SDJS-382 同題材但非同系列對照 | 418→507 |
| SNOS-290 | 既有 [S1 官方頁](https://s1s1s1.com/works/detail/SNOS290) 快照，系列「ドキドキ風俗初体験」 | 無 sibling；移除 SNOS-330／407 與 SNOS-409 跨系列對照 | 930→933 |

系列值以 `data/official-facts/<番號>.json` 既有已核對快照為準，並比對本站已發布作品的系列原文與片商資料；本次未重新取得 FANZA 商品頁內容，不把快照誤稱為當天即時核實。五頁均保留原比較段位置，以各頁情節和來源邊界撰寫，未用同一段套文，也未虛構同系列站內連結。

## 三遍差異與五項反向檢查

1. 派工差異：修改比較段、直接相連的跨系列時間軸或推薦句，以及必要的前台角度與 QA；沒有改首個 H2、FAQ、圖片、官方日期、版本片長、frontmatter 標題、URL 或索引狀態。
2. 逐頁通讀：FJIN-173 聚焦夫妻談話；ROYD-348 聚焦上下級互動；ROYD-362 聚焦假伴侶約定；SDJS-390 聚焦現場提問；SNOS-290 聚焦粉絲受邀設定。各頁均只解讀公開文字，不補觀看觀察或人物結局。
3. 逐項核對：五頁的官方系列原文、站內 sibling、原有比較連結與 QA `review_sha256` 均重新對照；hash 依改後 Markdown 原始位元組計算。

反向檢查：①同演員或同片商未冒充同系列；②相近番號與共同標籤未當系列證據；③比較段沒有非同系列作品連結；④五頁段落保留、正文 CJK 均未減少；⑤日期與片長未跨版本替換。未碰受保護頁、控制組、排除清單、轉址或下架。

另發現 ROYD-348 舊正文仍寫「片長未提供／缺片長」，與既有 official-facts 的 FANZA 官方頁 120 分鐘、配信版 116 分鐘不一致；這是 G 的版本欄位待補項，已另通知主代理，本 F 包沒有改動數字。

## 驗證與待審

`npm run content:validate`：950 已發布、952 總頁、0 blocker；`git diff --check` 通過。完整 `npm run validate` 通過（建置後內部壞鏈 0）；`lastmod:test` 10/10 通過；PR CI 待填。未合併。

審查端須在預覽及上線後，以手機 390px、桌機 1200px 各截全頁並實際查看五頁比較段、目錄、主要按鈕、圖片、外連與橫向捲動。本站尚未上線，無正式站截圖路徑。
