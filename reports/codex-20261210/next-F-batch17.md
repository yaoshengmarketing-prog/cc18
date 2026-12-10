# F 第十七批：八篇官方系列與站內 sibling 核對

- 草稿 PR：[＃406](https://github.com/yaoshengmarketing-prog/cc18/pull/406)（分支 `codex/next-f-series-batch17-20261211`；未合併）。
- 修正 START-602、659、665、YUJ-075、ROYD-350、380、MVSD-706、FTHTD-225 八篇比較及延伸選片段落；同步調整前台摘要、FAQ、QA 與 SHA。原段落保留，跨系列站內作品連結均已移除。
- START 三篇的官方系列未列；其餘五篇有官方系列名稱，但本站無可由相同系列及片商證明的已發布 sibling，因此暫不列比較作品。各篇改以本篇公開人物關係或企劃形式說明選片線索。

## 官方資料入口

| 番號 | 來源 | 系列核對 |
| --- | --- | --- |
| START-602 | [SOD 官方作品頁](https://sod-select.com/video/30407) | 既有快照未列。 |
| START-659 | [SOD 官方作品頁](https://sod-select.com/video/31015) | 既有快照未列。 |
| START-665 | [SOD 官方作品頁](https://sod-select.com/video/31255) | 既有快照未列。 |
| YUJ-075 | [ATTACKERS 官方作品頁](https://attackers.net/works/detail/YUJ075) | 本次可讀，列「冴えないモテない女性不信の僕を全肯定」。 |
| ROYD-350 | [FANZA 配信商品頁](https://video.dmm.co.jp/av/content/?id=royd00350) | 既有快照列「両リーグ性覇」。 |
| ROYD-380 | [FANZA 配信商品頁](https://video.dmm.co.jp/av/content/?id=royd00380) | 既有快照列「黒パンストを見せつける姉ちゃん」。 |
| MVSD-706 | [FANZA 配信商品頁](https://video.dmm.co.jp/av/content/?id=mvsd00706) | 既有快照列「人妻自宅サロン」。 |
| FTHTD-225 | [FANZA 配信商品頁](https://video.dmm.co.jp/av/content/?id=1fthtd00225) | 既有快照列「世界の終末～オハメ黙示録 最終性戦～」。 |

本次網頁擷取僅直接讀到 YUJ-075 官方頁；SOD、FANZA 頁受工具存取限制，沿用倉庫先前已核對的官方資料快照，不從搜尋摘要新增欄位。SONE-004 雖可讀官方頁，但出道宣傳提到演員「12歳から芸能活動」的過往經歷，為保守遵守年齡硬規則，本批撤回未提交改稿並留待查；未動該頁。

## 三遍審讀與五項逆查

1. 對照派工：只改比較、延伸選片與相應摘要／QA；未碰禁改頁、對照組、圖片、表格、官方日期片長、網址或排程。
2. 逐篇通讀：START-602 四種變裝、659 舞者與戀人誤會、665 劇團排練、YUJ-075 職場後輩、ROYD-350 辦公室權力、380 同住姊姊、MVSD-706 居家美容、FTHTD-225 天界任務；各段均回到本篇公開材料。
3. 對照系列：官方系列未列或站內沒有相同官方系列及片商的 sibling；未用同演員、同片商、服裝題材或相鄰番號推定前後篇。
4. 逆查作品內鏈：八篇改後正文 `/works/` 連結均為零，官方、女優、方法及來源連結保留。
5. 逆查 CJK 字數：START-602 1263→1362、659 1221→1231、665 1357→1373、YUJ-075 1337→1391、ROYD-350 1498→1598、380 1226→1269、MVSD-706 1076→1188、FTHTD-225 1273→1385，均未減少。
6. 逆查主標：八篇第一 H2 與 H2 數量維持原值，frontmatter `title` 未改；正文比較小標與 FAQ 改成系列核對。
7. 逆查 QA：八個 `review_sha256` 與改後 Markdown SHA-256 相同，原跨系列證據改用官方系列欄或本篇前提。
8. 逆查年齡、版本與禁改：八篇官方題名及已知簡介未明列國小、國中、高校生或未滿 18；既有官方日期及 DVD／配信片長未變。SONE-004 留待查且未改。

## 驗證與待續

- `npm run content:validate`：0 blocker（全站既有警告仍有 6730 項）；`git diff --check`：通過。
- `npm run validate`：本地完整通過，2622 頁建置、站內連結 0 壞連結。
- `npm run lastmod:refresh`、`npm run lastmod:test` 已完成，10 項測試通過並提交 lastmod。
- F3 後 337 頁候選，扣 F4–F17 共 142 頁，尚有 195 頁候選；其中 9 頁已審為原本合規，至少 20 頁有校園／年齡線索待查（含 SONE-004）。候選數不等於必然待改頁數。
- 390／1200 寬全頁截圖與上線後複查待審查端執行；本批不合併。
