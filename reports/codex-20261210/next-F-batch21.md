# F21 同系列比較修補回報（2026-12-11）

草稿 PR：[ #410](https://github.com/yaoshengmarketing-prog/cc18/pull/410)；分支 `codex/next-f-series-batch21-20261211`；僅供審查，不合併。本包修改 7 篇：DSOD-078、PPPE-449、AMBI-214、CEMD-889、DAM-067、DFDM-078、DVMM-443。

## 逐頁結果

| 番號 | 官方系列資料來源 | 站內比較處理 | 正文 CJK 前→後 |
| --- | --- | --- | --- |
| DSOD-078 | 既有 [ダスッ！作品頁](https://dasdas.jp/works/detail/dsod078) 與 DSOD-054 官方快照 | 官方系列同值，保留並加強 [DSOD-054](/works/dsod-054/) 比較，移除 DSOD-109／136 跨系列時間軸 | 787→904 |
| PPPE-449 | 既有 [OPPAI 作品頁](https://oppai-av.com/works/detail/PPPE449) 與 [PPPE-456 作品頁](https://oppai-av.com/works/detail/PPPE456) | 官方系列同值，改連 [PPPE-456](/works/pppe-456/)；移除 PPPE-455 與其他跨系列選片句 | 803→908 |
| AMBI-214 | 既有 [FANZA DVD 頁](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=h_237ambi214/) 快照 | 無同系列已發布 sibling；移除 NACT-184／187 | 904→953 |
| CEMD-889 | 既有 [FANZA DVD 頁](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=cemd889/) 快照 | 無 sibling；移除同演員與同片商跨系列連結 | 708→833 |
| DAM-067 | 既有 [FANZA 配信頁](https://video.dmm.co.jp/amateur/content/?id=dam067) 快照 | 無 sibling；移除僅有相同分類標籤的 ORECZ-724 | 833→930 |
| DFDM-078 | 既有 [FANZA DVD 頁](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=2dfdm078x/) 快照 | 無 sibling；移除 PYM-577 同演員跨系列連結 | 1087→1189 |
| DVMM-443 | 既有 [DEEPS 作品頁](https://deeps.net/item/detail.php?dvmm-443) 快照 | 無相同官方系列同值 sibling；移除 DVMM-442／445 同片商推薦 | 717→768 |

兩個有 sibling 的配對均逐頁核對 `data/official-facts` 系列同值與站內 published 狀態；其餘五頁未發現可核實同系列已發布作品。這次外部工具對上述官網／商品頁無法穩定重讀，因此以 repo 內已核對快照為證，不宣稱今天重新取得系列欄。CEMD-899 與 SIRO-5734／5749／5780 的原比較目標已同系列，這批未動；ABF-382 亦原本合規。來源欄空白或有衝突的候選繼續留待查。

## 三遍文字與五項反查

1. 對照派工：七頁只改比較段及周邊跨系列句、相應 QA；保留原段落、FAQ、圖片、frontmatter 標題、官方日期與版本片長。未動受保護頁、控制組、排除清單、網址、索引或轉址。
2. 通讀正文：DSOD-078 用便利店與服飾公司的工作背景說明同系列差異，PPPE-449 用原有不滿與突發目擊說明同系列差異；其餘各頁各依公開設定說明暫無可列作品。
3. 逐項核對：官方系列、番號、演員與片商對既有快照；原日期、片長與版本句均未改。過期 QA 比較句已改，`review_sha256` 依改後 Markdown 原始位元組重算。

五項反向檢查：①同系列配對雙方官方系列欄是否相同：DSOD-078／054、PPPE-449／456 已核對；②雙方是否已發布：均為 published；③是否把同演員／片商混入：本包七頁站內作品內鏈只剩上述兩個同系列目標；④段落與 CJK 是否縮減：均未刪段、CJK 見表增加；⑤日期與片長是否誤換版本：全部保留原數值與原版本。自寫文字未推定成片實況或官方前後篇。

## 驗證與待審

`npm run content:validate`：949 已發布、951 總頁、0 blocker；`git diff --check` 通過。完整 `npm run validate` 成功，含建置與站內連結稽核（0 broken links）。提交後 `npm run lastmod:refresh`、`npm run lastmod:test` 均成功（10/10）；PR CI 待查。未合併。

審查端須在預覽及上線後，以手機 390px、桌機 1200px 各截全頁並實際查看七頁比較段、同系列內鏈、目錄、主要按鈕、圖片、外連與橫向捲動。本站尚未上線，無正式站截圖路徑。
