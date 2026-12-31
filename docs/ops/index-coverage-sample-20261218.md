# 收錄追蹤樣本（2026-12-18）

樣本位於 data/seo/index-coverage-sample-20261218.json。每筆 target_cohort 是派工指定的抽樣位置，matched_cohort 紀錄資料是否證明屬於該組。抽樣組未滿時用同類頁面補足觀察名單，並保留實際的 GSC 狀態。

「已收錄、未見曝光」指網址檢查的 verdict 為 PASS，且本輪 28 天頁面成效匯出未回傳該網址。GSC 的隱私過濾和資料限制仍適用，因此曝光欄保留空值。「未被 Google 認識」、「已發現未收錄」及「已抓取未收錄」分別沿用網址檢查的三種回應。

internal_link_sources 計算生成 HTML 裡含有可追蹤 a href 的其他站內頁面，排除同頁連結。同一來源頁重複連入只計一次。known_indexed_link_sources 只計本輪實際確認 GSC verdict 為 PASS 的連入頁，作為已收錄連入的下限。sitemap 取自同一版 build，from_home 以首頁為起點沿原始 HTML 連結確認可達。

28 天的 Google 網頁搜尋成效期間為 2026-11-18 至 2026-12-15。查詢依 GSC 回傳的公開彙總列記錄。首次上線、首次發現、首次抓取及首次收錄等欄位缺乏完整歷史時留空。GSC 最近抓取時間採原始 UTC 時間。
