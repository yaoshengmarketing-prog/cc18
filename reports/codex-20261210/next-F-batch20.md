# F20 同系列比較修補回報（2026-12-11）

草稿 PR：[ #409](https://github.com/yaoshengmarketing-prog/cc18/pull/409)；分支 `codex/next-f-series-batch20-20261211`；僅供審查，不合併。本包修改 7 篇：EKDV-826、HEZ-933、MAAN-1192、MIAB-682、NACT-182、NACT-185、PPPE-455。

## 逐頁結果

| 番號 | 系列資料來源 | 比較段處理 | 正文 CJK 前→後 |
| --- | --- | --- | --- |
| EKDV-826 | 既有 FANZA 快照：[DVD 頁](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=ekdv826/) | 「彼女と癒され同棲生活」目前無可核實同系列 sibling；移除 ROYD-362、EKDV-828 跨系列推薦 | 844→952 |
| HEZ-933 | 既有 FANZA 快照：[DVD 頁](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=59hez933/) | 「置き配する人妻は生ものを届けます」無 sibling；移除 SQTE-717 延伸比較 | 576→665 |
| MAAN-1192 | 既有 MGS 快照：[商品頁](https://www.mgstage.com/product/product_detail/MAAN-1192/) | 「プールナンパ」無 sibling；移除 ECB-172、FNEW-025 同演員跨系列對照 | 1170→1253 |
| MIAB-682 | 可直接讀取 [MOODYZ 作品頁](https://moodyz.com/works/detail/MIAB682) | 官網系列欄「捜査官を辞めて妻になったのに…」，無 sibling；移除 MIKR-130 | 315→462 |
| NACT-182 | 既有 FANZA 快照：[DVD 頁](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=h_237nact182/) | 「オイルマニア」無 sibling；移除 NACT-186／187 跨系列比較 | 770→826 |
| NACT-185 | 既有 FANZA 快照：[DVD 頁](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=h_237nact185/) | 「マゾ覚醒人妻奴●」無 sibling；移除 BBAN-613 同演員推薦 | 1125→1199 |
| PPPE-455 | 既有 OPPAI 快照：[作品頁](https://oppai-av.com/works/detail/PPPE455) | 「全裸巨乳家政婦」無 sibling；移除 PPPE-449 同片商跨系列比較 | 907→983 |

各頁系列依 `data/official-facts` 的既有已核對快照；MIAB-682 官網目前可直接確認系列欄。其他 FANZA、MGS、OPPAI 頁在目前工具無法重讀，未冒稱新核實。FNS-271 候選先移出：既有快照寫 `series_status: listed`，目前可讀的 [FALENO 作品頁](https://faleno.jp/top/works/fns271/)卻找不到系列欄，故先不拿該值當官方同系列依據。MIDA-410 也另有官方系列欄空白與快照衝突，持續待查。這兩頁均未改動。

## 三遍文字與反向檢查

1. 對照派工：只改比較段、必要周邊跨系列推薦及對應 QA；保留原有段落、FAQ、圖片、官方日期、片長、演員名稱、frontmatter 標題、網址與索引狀態。
2. 通讀全文：七頁皆保留原題材與選片取捨，無可證實同系列 sibling 時明說暫無作品可列；小標配合段落內容，首主標不變。
3. 逐項核對：官方系列與片商對照現有快照，MIAB-682 再對官網；原日期、版本片長、人物署名均未改。QA 的過期跨系列選片句已修正，`review_sha256` 依改後 Markdown 原始位元組重算。

五項最可能出錯處：①把同演員誤認同系列：七頁均移除相關比較；②把同片商或相鄰品番誤認續作：各頁要求官方系列欄證據；③系列快照與當前官網衝突：FNS-271、MIDA-410 排除待查；④刪段或降低漢字數：七頁段落與 FAQ 未刪，CJK 見表均增加；⑤混淆 DVD／配信日期片長：未改任何原數值或版本句。受保護頁、控制組、排除清單、轉址與 URL 均未碰。

## 驗證與待審

`npm run content:validate`：949 已發布、951 總頁、0 blocker；`git diff --check` 通過。完整 `npm run validate` 成功，含建置與站內連結稽核（0 broken links）。提交後 `npm run lastmod:refresh`、`npm run lastmod:test` 均成功（10/10）；PR CI 待查。未合併。

手機 390px 與桌機 1200px 的全頁預覽及上線後截圖由審查端操作、查看：檢查七頁比較段、小標、目錄、主要按鈕、圖片、外連與橫向捲動。本站尚未上線，無正式站截圖路徑。
