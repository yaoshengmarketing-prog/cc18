# F22 同系列比較修補回報（2026-12-11）

草稿 PR：[#411](https://github.com/yaoshengmarketing-prog/cc18/pull/411)；分支 `codex/next-f-series-batch22-20261211`，堆疊於 H [#368](https://github.com/yaoshengmarketing-prog/cc18/pull/368)；僅供審查，不合併。本包修改 7 篇：GVG-362、GVH-891、NACT-205、NLD-034、REBD-1076、REBD-1085、ROE-522。

## 逐頁結果

| 番號 | 官方系列來源 | 比較段結果 | 正文 CJK 前→後 |
| --- | --- | --- | --- |
| GVG-362 | 既有 [FANZA DVD 頁](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=7gvg362/) 快照 | 無同系列站內 sibling；移除 NGOD-361、NNOD-002 同演員跨系列比較 | 617→712 |
| GVH-891 | 既有 [FANZA DVD 頁](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=gvh891/) 快照 | 無 sibling；移除 DSOD-097、EKDV-831 跨系列時間軸與比較句 | 729→888 |
| NACT-205 | 既有 [FANZA DVD 頁](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=h_237nact205/) 快照 | 無 sibling；移除 NACT-176、OTIN-030、SKTH-010 同演員比較 | 1047→1131 |
| NLD-034 | 既有 [FANZA DVD 頁](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=24nld034x/) 快照 | 無 sibling；移除 PRIAN-058、ROYD-348 跨系列推薦，保留演員來源寫法 | 883→1006 |
| REBD-1076 | 既有 [FANZA DVD 頁](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=h_346rebd1076/) 快照 | 官方系列「Haruka（莉々はるか）」；站內缺來源提及的前兩作頁，移除 REBD-1085 跨系列連結 | 1016→1147 |
| REBD-1085 | 既有 [FANZA DVD 頁](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=h_346rebd1085/) 快照 | 官方系列「Ui（天神羽衣）」；無 sibling，移除 START-650 同演員跨系列推薦 | 1065→1243 |
| ROE-522 | 可直接讀取 [マドンナ 官網作品頁](https://madonna-av.com/works/detail/ROE522) | 官網系列「MONROE新人デビュー」；站內無可核實同系列另一篇，移除 JUR-850 同片商推薦 | 794→947 |

ROE-522 的片商系列欄本次可讀；其餘 FANZA 商品頁在目前工具無法重讀，以 repo 內既有已核對 `data/official-facts` 快照為依據，不宣稱今天重新核實。全站官方快照的系列精確值未找到本包七頁的已發布 sibling；因此保留比較位置、明說無可列站內作品。GVH-891 原適合段稱缺片長，但同頁已有 DVD 120 分鐘與配信 124 分鐘，本包把該句改為「版本差異原因尚無紀錄」，避免自相矛盾，未改原版片長。

## 三遍文字與反向檢查

1. 對照派工：只改比較段及必要的周邊跨系列句、相應 QA；原段落、圖片、官方日期、版本片長、frontmatter 標題、URL 與索引狀態均保留。
2. 通讀：七頁各自依公開設定說明缺少哪種同系列證據，並保留可用的單篇選片取捨。REBD-1076 的來源提到前兩作，但本站沒有可連頁，不虛構站內連結。
3. 逐項核對：片商系列、人物署名、番號與來源快照核對；ROE-522 再查官網。日期、片長與版本未被替換，GVH-891 的相鄰矛盾句已修。REBD-1085 常見問題原仍提 START-650 跨系列比較，本次一併改為系列證據不足；H 的配信商品連結修正已保留。QA 中過期跨系列判斷已調整，`review_sha256` 依改後 Markdown 原始位元組重算。

五項反向檢查：①是否把相同演員當系列：七頁比較段均移除；②同片商形象片是否誤連：REBD-1076／1085 分屬不同系列；③來源中「前兩作」是否推成站內頁：未補不存在連結；④正文是否縮短：七頁段落未刪、CJK 見表均增加；⑤官方日期／片長是否混版：保留原數值與版本，GVH-891 的 120／124 分鐘沒有互換。未碰受保護頁、控制組、排除清單、轉址或下架。

## 驗證與待審

`npm run content:validate`：949 已發布、951 總頁、0 blocker；`git diff --check` 通過。完整 `npm run validate` 通過（含建置後連結稽核 0 壞鏈）；`lastmod:test` 10/10 通過；PR CI 待填。未合併。

審查端須在預覽及上線後，以手機 390px、桌機 1200px 各截全頁並實際查看七頁比較段、目錄、主要按鈕、圖片、外連與橫向捲動。本站尚未上線，無正式站截圖路徑。
