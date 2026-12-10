# F 第十三批：六篇無官方系列的比較段落

- 草稿 PR：[#402](https://github.com/yaoshengmarketing-prog/cc18/pull/402)（分支 `codex/next-f-series-batch13-20261211`；未合併）。
- 修正 DSOD-072、DSOD-074、DSOD-096、FNS-261、FNS-273、FNS-275 六篇舊作品頁。六篇的既有 `data/official-facts` 都記錄 `series: null`、`series_status: unlisted`，本站暫無同系列已發布頁可核實。
- 原比較段落及 FAQ 位置保留，按各頁原有公開設定說明選片界線，移除跨系列同演員作品連結；相應小標改成「同系列作品核對」或符合內容的名稱。六篇 QA 文章 SHA-256 同步，FNS-273／FNS-275 的舊跨系列 QA 判斷也改正。

## 官方資料入口

| 番號 | 官方來源 | 系列狀態 |
| --- | --- | --- |
| DSOD-072 | [ダスッ！](https://dasdas.jp/works/detail/dsod072) | 既有官方快照未列。 |
| DSOD-074 | [ダスッ！](https://dasdas.jp/works/detail/dsod074) | 既有官方快照未列。 |
| DSOD-096 | [ダスッ！](https://dasdas.jp/works/detail/dsod096) | 既有官方快照未列。 |
| FNS-261 | [FALENO](https://faleno.jp/top/works/fns261/) | 既有官方快照未列。 |
| FNS-273 | [FANZA 配信商品](https://video.dmm.co.jp/av/content/?id=1fns00273) | 既有官方快照未列。 |
| FNS-275 | [FALENO](https://faleno.jp/top/works/fns275/) | 既有官方快照未列。 |

本次網頁擷取工具無法直接開啟ダスッ！及 FALENO 頁，故使用倉庫先前已核對的官方事實快照，沒有根據搜尋摘要新增系列資訊。之後若官方頁更新，應重新核實。

## 三遍審讀與五項逆查

1. 對照派工：原段落、FAQ、主標、官方數字、日期、圖片、表格與出處保留；無禁改頁、對照頁、網址或排程變更。
2. 逐頁讀稿：六篇分別回到高傲人物宣傳、酷暑體感、採訪落差、網紅住處曝光、伴侶聽見職場傳聞、一週年多人企劃等原有公開前提；沒有用同演員身分補出續作。
3. 核對官方欄位：六篇 `series: null`、`series_status: unlisted`；沒有誤把片商、演員或相鄰番號當系列。
4. 逆查內鏈：改後六篇正文的 `/works/` 跨作品連結均為零；其餘官方出處與站內方法連結保留。
5. 逆查中文字數：DSOD-072 1437→1495、DSOD-074 1567→1584、DSOD-096 883→977、FNS-261 623→728、FNS-273 1241→1260、FNS-275 1086→1116，均未減少。
6. 逆查主標與段落：H2 數量、第一 H2 和 frontmatter title 未改；涉及比較的小標與 FAQ 文字已改成貼合內容。
7. 逆查 QA：六個 `review_sha256` 與改後 Markdown SHA-256 一致；FNS-273／FNS-275 的品質依據已不再推薦跨系列作品。
8. 逆查年齡與連結：六篇官方題名與來源簡介未明列國小、國中、高校生或未滿 18；`npm run validate` 包含建置與站內連結掃描。

## 驗證與待續

- `npm run validate`：本地完整通過，包含建置與站內連結掃描，0 壞連結。
- `git diff --check`：通過；提交後 `npm run lastmod:refresh` 與 `npm run lastmod:test` 見本分支提交紀錄。
- F3 後 337 頁候選，扣 F4–F13 共 112 頁，仍有 225 頁候選；其中 9 頁已審為原本合規、17 頁校園或年齡線索待查。候選數不等於必須改寫的頁數。
- 預覽及上線後的 390／1200 寬全頁截圖、正式站複查由審查端親自做；本批不合併。
