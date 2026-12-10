# F 第十二批：同系列互連與跨系列比較清理

- 草稿 PR：[#401](https://github.com/yaoshengmarketing-prog/cc18/pull/401)（分支 `codex/next-f-series-batch12-20261211`；未合併）。
- 修改 5 篇：DASS-562、DSOD-069、JUQ-501、MIDV-231、YMDD-515。另補 `data/official-facts/DSOD-069.json` 片商 `ダスッ！`，來源是其 [ダスッ！官方作品頁](https://dasdas.jp/works/detail/dsod069)。
- [DASS-562 官方頁](https://dasdas.jp/works/detail/dass562)與 [DSOD-069 官方頁](https://dasdas.jp/works/detail/dsod069)在倉庫已核實資料中列同一系列「出張先で集中豪雨 嫌いな上司の前でまさか酔い潰れ…突然の相部屋」，兩者同屬ダスッ！；比較段落改成互相連結，僅比較來源簡介明列的酒會與候車兩種起點。官方未列可核對的集數或先後作順序，不推算。
- [JUQ-501](https://madonna-av.com/works/detail/JUQ501)、[MIDV-231](https://moodyz.com/works/detail/MIDV231)、[YMDD-515](https://video.dmm.co.jp/av/content/?id=ymdd00515) 有官方系列名稱，但本站暫無能核實的同系列已發布對照頁；保留比較段落和作品自身選片線索，移除跨系列同演員作品連結及相關 FAQ 指向。

## 三遍審讀與五項逆查

1. 對照派工：五篇原段落仍在，DASS-562／DSOD-069 僅連官方同系列，另三篇不列其他作品；禁改檔、對照頁、主標、網址、圖片、發售日及片長未動。
2. 逐篇讀稿：兩篇豪雨出差的酒會與候車起點沒有混寫；其餘三篇只依本片公開前提描述選片界線，不評論成片品質。
3. 核對名稱與來源：兩篇系列字串完全相同，片商均為ダスッ！；JUQ-501／MIDV-231／YMDD-515 的官方系列名稱各與本片資料相符。新增 DSOD-069 maker 取官方片商站。
4. 逆查跨系列作品內鏈：DASS-562 正文只連 DSOD-069，DSOD-069 只連 DASS-562；其餘三篇沒有作品內鏈。
5. 逆查中文字數：DASS-562 1668→1672、DSOD-069 1550→1582、JUQ-501 1371→1408、MIDV-231 1253→1293、YMDD-515 1257→1348；均不減少。
6. 逆查標題與段落：各篇 H2 數量、第一 H2、frontmatter title、原 FAQ 數量未刪減。
7. 逆查 QA：五個 `review_sha256` 等於改後 Markdown SHA-256；摘要及證據中已不把跨系列作品當現在比較對象。
8. 逆查年齡禁改頁與站內連結：五篇官方題名及來源簡介未明列國小、國中、高校生或未滿 18；`npm run validate` 包含連結檢查。

## 驗證與待續

- `npm run content:validate`：0 blocker；`npm run official-facts:test`：55/55 通過；`git diff --check`：通過。
- `npm run validate`：本地完整通過，包含建置與站內連結檢查；0 壞連結。
- 提交後須跑 `npm run lastmod:refresh`、`npm run lastmod:test` 並提交 lastmod。
- F3 後 337 頁候選，扣 F4–F12 共 106 頁，尚有 231 頁候選；其中 9 頁已審為本來合規而不需動，17 頁含校園／年齡線索待查。候選數不是必然待改數。
- 390／1200 寬全頁截圖與上線後複查由審查端親自執行；本 PR 不合併。
