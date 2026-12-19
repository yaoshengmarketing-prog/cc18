# G2：ROYD-348 片長說明獨立補正

- 基線：`origin/main` 的 `2c026f3b`，獨立分支 `next2/g2-royd348-20261211`；取代疊在 F23 上的 #421。本次只處理 1 頁，不帶入 F23 的比較段變更，不合併。
- 修正作品資料、讀者建議與分數說明三處「沒有片長」的矛盾。來源檔未列片長與官方各版已有片長分開說明；讀者可依版本查片長，實際視聽效果仍無觀看依據。
- 沿用已核實的 `data/official-facts/ROYD-348.json`：DVD 120 分鐘、配信版 116 分鐘。既有日期、數字與來源網址原樣保留。本次 web 工具開啟兩個商品頁均失敗，沒有把歷史紀錄改標為今日即時查證。
- DVD 歷史來源：<https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=royd348/>；配信歷史來源：<https://video.dmm.co.jp/av/content/?id=royd00348>。
- 正文漢字數（排除 frontmatter，Unicode Script=Han）：main 822 → 新版 866；所有小標、站內外連結、段落、評分、圖片、frontmatter 均保留。review SHA-256 與正文對齊；正文先提交，再刷新 lastmod。

## 三遍閱讀

1. 對照工單與 diff：只有 ROYD-348 正文、對應審核 hash、lastmod 以及本回報；受保護番號、30 頁對照組、排程、網址、索引設定均未改。
2. 通讀整頁：main 的同演員時間軸、同片商比較與全部連結保留；正文不再聲稱完全沒有片長，讀者建議與資料區一致。
3. 逐筆資料核對：與既有官方資料逐項對照 DVD 120、配信 116；來源檔 2026-09-04 未改稱配信開始日，既有官方發售日 2026-09-08 原樣保留。未新增人名或來源事實。

## 五處反查

1. 誤混 DVD 與配信版本：兩筆既有片長分行原樣保留，`official-facts:test` 55/55 通過。
2. 帶入 F23 刪除的比較段：對照 main，時間軸及比較段逐字不變，全部連結序列相同。
3. 日期或凍結標題被改：frontmatter 完全相同，正文日期原樣保留。
4. 正文縮短或漏區塊：漢字增加 44，小標序列完全相同，未刪段落、表格、FAQ、圖片或官方數字。
5. 審核雜湊與 lastmod 過期：以實際 UTF-8 檔案計算 SHA-256，正文提交後刷新 lastmod，並跑內容與日期檢查。

## 驗證與交付狀態

- `npm ci --no-audit --no-fund` 成功；`npm run official-facts:test` 55/55；`npm run content:validate` 0 blocker（既有 warning 保留）。
- `npm run validate` 完整通過（exit 0，含建置與所有 postbuild）；`npm run lastmod:test` 10/10；`git diff origin/main...HEAD --check` 通過。完整日誌另存 `cc18-ops/briefs/next2-G2-validate.log`。PR #430 等待最新 head 的 CI 通過後改可審核，最終結果寫入本機同名回報。
- 本頁既有官方資料未見明示未成年線索，未擴大到其他頁撰寫；本項沒有跳過的未成年候選頁。
- 未部署、不合併。審查端仍需在預覽及上線後對 `/works/royd-348/` 做手機 390px／桌機 1200px 全頁檢查，確認文字、目錄、連結與既有圖表。Codex 不代做審查端截圖。
- F2 若另改本頁比較段，後續合併須以最終正文重算 review hash 與 lastmod；本 PR 不擅自帶入其他任務。
