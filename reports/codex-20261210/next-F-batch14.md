# F 第十四批：七篇無官方系列頁的比較修正

- 草稿 PR：[＃403](https://github.com/yaoshengmarketing-prog/cc18/pull/403)（分支 `codex/next-f-series-batch14-20261211`；未合併）。
- 修正 DSOD-010、DSOD-080、DSOD-136、DVAJ-756、DVAJ-757、DVMM-444、FNS-244 七篇比較段落及相應 FAQ／資料說明；原段落、小標位置保留，跨系列作品內鏈均已移除。各篇既有 `data/official-facts` 均為 `series: null`、`series_status: unlisted`。
- 依每篇原有公開前提分別說明四人夜間泳池、旅館女將客訴、職場衝突延伸至上司家庭、單一演員企劃、大學友人留宿、隔壁已婚住戶、職場後輩借宿的選片界線；沒有把同演員、同片商或相鄰番號當官方系列。

## 官方資料入口

| 番號 | 官方來源 | 核對限制 |
| --- | --- | --- |
| DSOD-010 | [ダスッ！](https://dasdas.jp/works/detail/dsod010) | 既有快照系列未列。 |
| DSOD-080 | [ダスッ！](https://dasdas.jp/works/detail/dsod080) | 既有快照系列未列。 |
| DSOD-136 | [ダスッ！](https://dasdas.jp/works/detail/dsod136) | 既有快照系列未列。 |
| DVAJ-756 | [FANZA 配信商品](https://video.dmm.co.jp/av/content/?id=dvaj00756) | 片商為アリスJAPAN，既有快照系列未列。 |
| DVAJ-757 | [FANZA DVD 商品](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=dvaj757/) | 片商為アリスJAPAN，既有快照系列未列。 |
| DVMM-444 | [ディープス](https://deeps.net/item/detail.php?dvmm-444) | 既有快照系列未列。 |
| FNS-244 | [FALENO](https://faleno.jp/top/works/fns244/) | 既有快照系列未列。 |

本次以倉庫先前已核對的官方資料快照判斷系列欄；網站若無法直接擷取，不從搜尋摘要新增欄位。FNS-244 的原對照曾提及另一部師生題材、角色年齡與學制待查，本批移除這種跨系列對照，未修改該另一頁。

## 三遍審讀與五項逆查

1. 對照派工：七篇原比較段落與 FAQ 保留，主標、官方發售日、片長、圖片、表格及出處未刪；沒有修改禁改頁、網址、排程或對照組。
2. 逐篇通讀：每段都回到本篇公開人物關係、場所或企劃形式，沒有假稱看過影片或憑演員推續作。
3. 核對事實欄位：七篇官方系列均未列；DVAJ-756／757 的片商是アリスJAPAN，DVMM-444 是ディープス，避免將番號前綴誤當ダスッ！。
4. 逆查跨系列內鏈：七篇改後正文的其他 `/works/` 連結均為零；其他官方資料與方法連結未移除。
5. 逆查 CJK 字數：DSOD-010 1497→1573、DSOD-080 1486→1539、DSOD-136 938→1038、DVAJ-756 1462→1529、DVAJ-757 695→795、DVMM-444 1512→1565、FNS-244 1261→1422，均未減少。
6. 逆查主標與段落：各篇 H2 數量和第一 H2 不變，frontmatter title 不變；誤導性的比較小標已調整。
7. 逆查 QA：七個 `review_sha256` 均等於改後 Markdown SHA-256；DSOD-136、DVAJ-757 的舊跨系列證據文字已修正。
8. 逆查年齡及站內連結：七篇官方題名與來源簡介未明列國小、國中、高校生或未滿 18；完整 `npm run validate` 包含站內連結檢查。

## 驗證與待續

- `npm run content:validate`：0 blocker；`git diff --check`：通過。
- `npm run validate`：本地完整通過，2622 頁建置與站內連結檢查通過，0 壞連結。
- `npm run lastmod:refresh`、`npm run lastmod:test` 已完成，10 項測試通過並提交 lastmod。
- F3 後 337 頁候選，扣 F4–F14 共 119 頁，尚有 218 頁候選；其中 9 頁已審為原本合規、17 頁校園／年齡線索待查。候選數不等於必然待改頁數。
- 390／1200 寬全頁截圖與上線後複查須由審查端親自執行；本批不合併。
