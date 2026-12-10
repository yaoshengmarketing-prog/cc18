# F 第十批：舊作品頁同系列比較修正

- 草稿 PR：[#399](https://github.com/yaoshengmarketing-prog/cc18/pull/399)（分支 `codex/next-f-series-batch10-20261211`；未合併）。
- 修改 7 頁：DASS-553、DLDSS-565、DOKS-690、DOKS-694、DSOD-084、DSOD-114、DSOD-119。
- 這 7 頁的 `data/official-facts/<ID>.json` 均記錄 `series: null`；本站未找到能以官方系列名稱確認的已發布對照頁。因此保留原比較段落位置與選片資訊，改寫為逐篇的同系列核對說明，不列同演員、同片商或相鄰番號的跨系列作品。段落標題隨內容改成「同系列作品核對」。DOKS-690 原有的跨系列條列與資料評分理由也同步改正。
- 各頁 `data/review-quality/<ID>.json` 的文章 SHA-256 已更新；與改後正文不符的選片摘要、編輯判斷與證據描述一併修正。

## 來源核對

| 番號 | 官方商品資料入口 | 核對結論 |
| --- | --- | --- |
| DASS-553 | [ダスッ！](https://dasdas.jp/works/detail/dass553) | 官方系列欄未列；既有 `official-facts` 記錄為 null。 |
| DLDSS-565 | [DAHLIA](https://dahlia-av.jp/works/dldss565/) | 官方頁未列系列；「相關作品」不是系列證據。 |
| DOKS-690 | [FANZA DVD](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=h_139doks690/) | 既有官方資料未列系列；相鄰番號不是系列證據。 |
| DOKS-694 | [FANZA 配信](https://video.dmm.co.jp/av/content/?id=36doks00694) | 既有官方資料未列系列；演員重疊不是系列證據。 |
| DSOD-084 | [ダスッ！](https://dasdas.jp/works/detail/dsod084) | 官方系列欄未列；既有 `official-facts` 記錄為 null。 |
| DSOD-114 | [ダスッ！](https://dasdas.jp/works/detail/dsod114) | 官方系列欄未列；既有 `official-facts` 記錄為 null。 |
| DSOD-119 | [ダスッ！](https://dasdas.jp/works/detail/dsod119) | 官方系列欄未列；既有 `official-facts` 記錄為 null。 |

DAHLIA 頁面可直接讀取；ダスッ！及部分 FANZA 網頁在本次工具中無法開啟，相關系列欄採用倉庫內先前已核對的官方資料快照，沒有用網搜摘要補值。官網日後若增列系列，應重新核對。

## 三遍差異審讀與五項逆查

1. 對照派工單：7 頁原比較段落與小標仍在；沒有碰禁改頁、對照頁、網址、排程、發售日、片長或圖片。DOKS-690 額外修正同一篇的跨系列條列。
2. 逐篇通讀：改寫各頁仍回到原片的公開人物關係或企劃形式，沒有假裝觀看成片，也沒有把相同演員／片商當系列。
3. 逐項核對：7 頁的官方系列快照皆為 `null`；每頁正文 CJK 字數由 1239→1253、905→1013、1542→1581、1104→1158、1256→1276、885→990、850→960。
4. 逆查是否留下跨系列內鏈：7 頁正文已無跨作品 `/works/` 連結；DSOD-119 只保留原有指向自己的作品頁。
5. 逆查是否誤刪段落或主標：所有 H2 數量不變，第一 H2 與前台標題欄未改。
6. 逆查是否讓 QA 對不到正文：7 個 `review_sha256` 均等於改後 Markdown 的 SHA-256。
7. 逆查是否觸碰年齡禁改頁：7 頁官方題名／來源簡介沒有明列國小、國中、高校生或未滿 18；風險候選另留待查。
8. 逆查是否造成站內壞連結：`npm run validate` 建置與站內連結檢查通過。

## 驗證及待續

- `npm run content:validate`：0 blocker。
- `npm run validate`：通過；既有 TypeScript 警告未阻擋。
- `git diff --check`：通過。
- `npm run lastmod:test`：隨完整驗證通過；提交後另刷新並重測。
- 本批完成後，F3 後 337 頁待查清單扣除 F4–F9 共 89 頁、再扣本批 7 頁，仍有 241 頁需分批處理或查證，其中 17 頁含校園／年齡相關風險詞，暫未修改。DLDSS-546 的官方描述有「同じクラス」「夏休み」「学生たち」，先列待查而不動。
- 版面預覽與 390／1200 寬全頁截圖須由審查端親自執行；本批尚未合併或上線，正式站複查待審查端合併後進行。
