# F25 同系列比較修補回報（2026-12-11）

草稿 PR：[#414](https://github.com/yaoshengmarketing-prog/cc18/pull/414)；分支 `codex/next-f-series-batch25-20261211`，堆疊於 H [#368](https://github.com/yaoshengmarketing-prog/cc18/pull/368)；僅供審查，不合併。本包修改 MILK-308、PRIAN-055、TPIN-102 三篇。

## 逐頁結果

| 番號 | 官方系列來源 | 比較段結果 | 正文 CJK 前→後 |
| --- | --- | --- | --- |
| MILK-308 | 既有 [FANZA DVD 頁](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=h_1240milk308/) 快照，系列欄未列 | 保留比較段與女優署名，移除 DSOD-119 同演員跨系列推薦 | 996→1017 |
| PRIAN-055 | 既有 [FANZA DVD 頁](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=n_1544prian055btk/) 快照，系列仍待核 | 保留比較段；移除 EBWH-373 同演員跨系列推薦，等待片商系列資料 | 1114→1165 |
| TPIN-102 | 既有 [FANZA 配信頁](https://video.dmm.co.jp/av/content/?id=tpin00102) 快照，系列欄未列 | 保留比較段；移除 TPIN-103 同片商跨系列推薦，聚焦本作家庭設定 | 1040→1057 |

系列值與待核狀態以 repo 內 `data/official-facts/<番號>.json` 既有快照為依據；本次未重新取得 FANZA 商品頁內容，不宣稱當天即時核實。三篇均沒有可由官方系列原文證實的已發布站內 sibling。MILK-308 與 H 正文重疊，已保留 H 將無效 API 連結改為配信商品頁的修正，並依合併後正文重算 QA hash。PRIAN-055 系列仍待核，不把欄位空白當成「片商確認無系列」。

## 三遍差異與五項反向檢查

1. 派工差異：只改比較段、直接連動的編輯角度和 QA；原段落、首個 H2、FAQ、圖片、日期、版本片長、標題、URL 與索引狀態保留。
2. 逐頁通讀：MILK-308 的十週年精選、PRIAN-055 的避暑地寫真、TPIN-102 的家庭秘密各有自己的選片理由，不補觀看觀察或人物結局。
3. 逐項核對：官方系列欄的 unlisted／pending 狀態、原跨作品連結與本站 sibling 逐頁比對；QA `review_sha256` 依改後 Markdown 原始位元組重算。

反向檢查：①同演員與同片商未冒充系列；②相近番號與題材未作系列證據；③比較段不含非同系列作品連結；④三頁正文 CJK 均增加，段落未刪；⑤官方日期與片長未混版。未碰受保護頁、控制組、排除清單、轉址或下架。

## 驗證與待審

`npm run content:validate`：950 已發布、952 總頁、0 blocker；`git diff --check` 通過。完整 `npm run validate` 通過（建置後內部壞鏈 0）；`lastmod:test` 10/10 通過；PR CI 待填。未合併。

審查端須在預覽及上線後，以手機 390px、桌機 1200px 各截全頁並查看三頁比較段、目錄、主要按鈕、圖片、外連與橫向捲動。本站尚未上線，無正式站截圖路徑。
