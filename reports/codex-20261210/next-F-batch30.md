# F30 同系列比較修補回報（2026-12-11）

草稿 PR：[#419](https://github.com/yaoshengmarketing-prog/cc18/pull/419)；分支 `codex/next-f-series-batch30-20261211`；僅供審查，不合併。本包修改 DFE-118、NAMH-074、START-632、ZOOO-311 四篇。

## 逐頁結果

| 番號 | 官方系列依據 | 比較段結果 | 正文 CJK 前→後 |
| --- | --- | --- | --- |
| DFE-118 | 既有 [FANZA DVD 頁](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=2dfe118x/) 官方快照：系列「責め続け中出し漬け」 | 移除 MISM-456 同演員紀念企劃對照，保留首次加入系列的宣傳界線；QA 評論證據同步修正 | 473→522 |
| NAMH-074 | 既有 [FANZA DVD 頁](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=1namh074/) 官方快照：系列「至高の膣内射精」 | 移除 MIDA-785、MIDA-851 跨系列題材對照；保留宣傳數字不可推算章節的限制 | 716→748 |
| START-632 | 既有 [FANZA DVD 頁](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=1start632/) 官方快照：系列「尿意限界中に中出し性交で失禁イキ」 | 移除 START-601 同片商設局對照，保留假採訪三場景與資訊落差；QA 評論證據同步修正 | 538→600 |
| ZOOO-311 | 既有 [FANZA 配信頁](https://video.dmm.co.jp/av/content/?id=h_1515zooo00311) 官方快照：系列未列 | 移除 DSOD-105、WAAA-705 同演員跨系列對照，連同摘要與 FAQ 相應句子修正；配信 240 分鐘不變 | 1051→1111 |

四篇均無可由官方系列資料核實的已收錄 sibling，因此保留比較位置並明說暫無可列作品。外站本輪未逐頁即時重取，以 repo 已保存的 `data/official-facts` 快照及來源紀錄為準，不宣稱即時核對。官方系列未列不等於官方斷言「無系列」。DFE-118 原文的「蘿莉」與 NAMH-074 標籤「學生妹」不是明示高中生／未滿 18 歲身分；沒有改寫來源原文，也未據此推定年齡。

## 三遍差異與五項反向檢查

1. 對照派工：只改比較段、必要周邊跨系列句與 QA；保留首 H2、title／seoTitle／socialTitle、來源原題、官方日期、DVD／配信片長、圖片、既有段落及 FAQ。無頁面刪除、轉址、下架或 noindex。
2. 逐頁通讀：DFE-118 的系列挑戰仍是宣傳設定；NAMH-074 的 19 發與分組數字未當成章節證據；START-632 的假採訪未當真實紀錄；ZOOO-311 的四名演員未寫成同一家人。沒有補寫觀看觀察。
3. 逐筆核對：四份官方快照的番號、系列狀態與版本來源；正文 CJK 和 `/works/` 連結逐頁計數；QA `review_sha256` 依改後 Markdown 原始 UTF-8 位元組重算。

反向檢查：①同演員／同片商／相似題材未冒充系列；②四頁正文比較段跨系列 `/works/` 連結已清空；③正文 CJK 全增加且原段落位置仍在；④ZOOO-311 的配信版 240 分鐘及 START-632 的 DVD／配信兩版片長沒有混用；⑤未改受保護頁、控制組、索引、圖片或官方來源事實。START-601 的校園設局連結僅從 START-632 刪除，START-601 頁未動。

## 驗證與待審

`npm run content:validate`：951 已發布、953 總頁、0 blocker；完整 `npm run validate` 通過，建置後內部壞鏈 0；`git diff --check` 與 `lastmod:test`（10/10）通過。PR CI 待填。未合併。

審查端須在預覽及上線後，以手機 390px、桌機 1200px 各截全頁並查看四頁比較段、FAQ、主要按鈕、圖片與橫向捲動。本站尚未上線，無正式站截圖路徑。
