# F18 同系列比較修補回報（2026-12-11）

草稿 PR：[ #407](https://github.com/yaoshengmarketing-prog/cc18/pull/407)（僅供審查，不合併）。分支：`codex/next-f-series-batch18-20261211`。本包 4 篇：MIH-002、PRED-907、THPA-16、VENX-098。

## 修改與證據

| 番號 | 官方案件來源 | 站內同系列結果 | 正文 CJK（前→後） |
| --- | --- | --- | --- |
| MIH-002 | 本中既有官方快照：[作品頁](https://honnaka.jp/works/detail/MIH002) | 未有另一篇可同時證實相同官方系列與已發布狀態；移除同演員跨系列推薦 | 1045→1125 |
| PRED-907 | FANZA 既有官方快照：[商品頁](https://video.dmm.co.jp/av/content/?id=pred00907) | 同上；比較段與 FAQ 均不列跨系列替代頁 | 864→957 |
| THPA-16 | GIGA 既有官方快照：[作品頁](https://www.giga-web.jp/product/index.php?product_id=7753) | 官網系列欄「スーパーヒロイン危機一髪」；本站無可核實同系列另一篇 | 1104→1219 |
| VENX-098 | FANZA 既有官方快照：[商品頁](https://video.dmm.co.jp/av/content/?id=venx00098) | 未有另一篇可同時證實相同官方系列、片商與已發布狀態；移除同演員跨系列推薦 | 1023→1186 |

本次外部工具無法重讀本中與 FANZA 商品頁；GIGA 頁停在年齡確認畫面。上述系列資料依 repo 內 2026-12-03 至 12-06 已核對 `data/official-facts` 快照，未把本次無法開啟的網站稱作新核實。站內 sibling 依目前 `data/official-facts`、已發布正文與 F 待查清單比對。MIDA-410 原列候選，但即時可讀的 [MOODYZ 官網](https://moodyz.com/works/detail/MIDA410)「シリーズ」欄為空，與舊快照寫「listed」衝突；本包未修改該頁，留待資料糾正。

## 三遍文字與五項反查

1. 對照派工單：4 篇只改比較段、必要的周邊跨系列句及 QA；保留每頁段落、FAQ、日期、片長、圖片、站內人物連結與原 frontmatter 標題。
2. 通讀：比較段標題已符合「同系列核對」，無 sibling 時明說暫無作品，沒有跨系列作品連結；正文 CJK 四頁均增加。
3. 資料逐項：系列與片商對現有官方快照；正文既有日期、版本、片長與人物署名逐筆保留，未填新數字。MIDA-410 快照衝突已移出。

五項最可能錯處反查：①比較作品是否同官方系列：本包未列無證據 sibling；②是否誤動主標與卡片標題：frontmatter 未變，首 H2 未變；③日期片長是否混版：原句與數值均未改；④是否刪段或降字數：四頁段落數不減、CJK 見表；⑤是否留下比較段以外的跨系列推薦：已檢視本包四頁正文並刪除／改寫相應句子。QA `review_sha256` 以改後 Markdown 原始位元組 SHA-256 更新。

## 驗證與待審

`npm run content:validate`：949 已發布、951 總頁、0 blocker；`git diff --check` 通過。完整 `npm run validate` 成功（內含建置、站內連結稽核，0 broken links）；提交後 `npm run lastmod:refresh` 與 `npm run lastmod:test` 均成功，10/10 tests。PR CI 結果待查。未碰受保護頁、控制組、排除清單、網址、索引或轉址；未合併。

畫面檢查交審查端：預覽與上線後，4 頁分別在手機 390px、桌機 1200px 截全頁並實際查看比較段、圖片、目錄、主要按鈕、外連與橫向捲動；本站尚未上線，無正式站截圖路徑。
