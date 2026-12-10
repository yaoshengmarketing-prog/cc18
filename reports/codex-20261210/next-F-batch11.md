# F 第十一批：同系列比較頁核對

- 草稿 PR：[#400](https://github.com/yaoshengmarketing-prog/cc18/pull/400)（分支 `codex/next-f-series-batch11-20261211`；未合併）。
- 修改 5 頁：MIDA-856、MNGS-089、PPPE-457、PPPE-458、PRED-904。僅改原比較段落、相應品質紀錄及 PPPE-457 的官方事實資料。
- MIDA-856、MNGS-089、PPPE-458、PRED-904：片商官方系列欄未列，本站未找到可核對的同系列已發布頁；保留段落位置與逐篇選片線索，不列跨系列比較作品。
- PPPE-457：OPPAI 官方單品頁的「シリーズ」欄空白，但[官方商品介紹](https://oppai-av.com/works/detail/PPPE457)明稱「人氣系列」，標題是「スペンス乳腺開発クリニック」。既有 [PPPE-442 官方資料](https://oppai-av.com/works/detail/PPPE442)同名，倉庫官方事實亦列相同系列；故保留並連到同系列 PPPE-442，將 PPPE-457 的 `series` 與 `maker` 補成官方可證實值。這筆修正需與 F 第三批 #386 對 PPPE-442 的 maker 修正依序審閱。

## 核對來源

| 番號 | 片商官方頁 | 系列結論 |
| --- | --- | --- |
| MIDA-856 | [MOODYZ](https://moodyz.com/works/detail/MIDA856) | 系列欄未列。 |
| MNGS-089 | [MOODYZ](https://moodyz.com/works/detail/MNGS089) | 系列欄未列。 |
| PPPE-457 | [OPPAI](https://oppai-av.com/works/detail/PPPE457) | 單品欄空白，但商品介紹明寫人氣系列；同名 PPPE-442 可比。 |
| PPPE-458 | [OPPAI](https://oppai-av.com/works/detail/PPPE458) | 系列欄未列。官方文案有教室、制服情境，但未明列高校生或未滿 18，未據此推斷年齡。 |
| PRED-904 | [PREMIUM](https://premium-beauty.com/works/detail/PRED904) | 系列欄未列。 |

## 三遍審讀與五項逆查

1. 對照 F 派工：段落及 H2 保留，原始主標、日期、片長、表格、FAQ、圖片均未變；無頁面刪除、網址或禁改檔變動。
2. 逐頁讀改後正文：四篇無系列頁都回到本片的公開設定；PPPE-457 只比較官方同名系列，沒有以演員重疊推定系列。
3. 核對官方欄位：四篇 `series: null`，PPPE-457 的官方介紹及 PPPE-442 同名資料支持系列與片商；各頁 QA SHA-256 對應改後 Markdown。
4. 逆查跨系列內鏈：四篇無系列頁的正文沒有其他作品內鏈；PPPE-457 唯一作品內鏈指 PPPE-442。
5. 逆查中文字數：MIDA-856 573→639、MNGS-089 624→711、PPPE-457 579→678、PPPE-458 581→681、PRED-904 595→678，均未減少。
6. 逆查小標、主標：H2 數量不變，第一 H2 及 frontmatter title 沒有修改。
7. 逆查人物年齡與來源：五篇官方題名／可讀簡介未明列國小、國中、高校生或未滿 18；PPPE-458 的教室與制服僅照文案當情境，不推斷年齡。
8. 逆查官方版本與連結：本批沒改發售日或片長；完整站內連結檢查由 `npm run validate` 驗證。

## 驗證及待續

- `npm run official-facts:test`：55/55 通過；`npm run series:test`：15/15 通過。
- `npm run content:validate`：0 blocker。
- `npm run validate`：本機跑到 `movie-cards:test` 的暫存 Git clone 時，沙箱 MSYS `NtCreateDirectoryObject... Access denied`，測試子程序無法建立 clone；前述內容測試已過，完整 gate 仍待 PR CI。
- `npm run build`：通過，2620 頁完成建置及 SEO postbuild 檢查。
- `npm run internal-links:test`：通過，0 壞站內連結。
- `git diff --check`：通過。
- `npm run lastmod:test`：見提交後的刷新與重測。
- F3 後候選 337 頁，扣除 F4–F10 共 96 頁及本批 5 頁，尚有 236 頁候選；其中 9 頁已審為原本合規而無需改，17 頁風險待查。候選數不是待改必然頁數。
- 版面預覽、390 與 1200 寬全頁截圖由審查端親自進行；尚未合併或上線，正式站複查待上線後。
