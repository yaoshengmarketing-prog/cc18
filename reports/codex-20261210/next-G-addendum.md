# G 片長版本補正：ROYD-348

- 狀態：待審草稿 PR；不合併。此補正接在 F23 草稿 PR 之後，避免兩個 PR 同時改同一頁。
- 問題：頁末已分別記錄官方 DVD 版 120 分鐘、FANZA 配信版 116 分鐘，正文與評分說明卻仍寫「片長未提供／缺片長」。
- 處理：正文改為說明來源檔沒有片長、官方有分版本資料；適合讀者與評分句同步修正。保留頁末兩筆各自的數字與來源、原始標題、全部段落及既有結論。重新計算評析核准雜湊。
- 來源：[DVD 商品資料](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=royd348/) 120 分鐘；[配信版商品資料](https://video.dmm.co.jp/av/content/?id=royd00348) 116 分鐘。數值沿用已提交的 `data/official-facts/ROYD-348.json`；本次直接開啟兩頁受到網站限制，未宣稱重新即時核對。
- 驗證：`npm run official-facts:test` 55/55 通過；`npm run content:validate` 0 blocker；`npm run lastmod:refresh` 已在正文提交後更新索引；`npm run validate` 全部通過；`git diff --check` 通過。回看了正文、適合讀者、評分與頁末兩筆數字的關係。
- 反向檢查：沒有把來源檔日期改稱發售日；沒有混用 120 與 116 分鐘；沒有更動原始來源欄位、凍結標題或比較作品段落；沒有刪除段落；沒有合併或轉址頁面。
