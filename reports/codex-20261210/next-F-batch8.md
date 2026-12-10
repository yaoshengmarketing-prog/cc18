# F 第八批：舊作品比較段落核對

## 範圍與結果

本批處理 IPZZ-916、IPZZ-927、IPZZ-941、SNOS-392、SNOS-399、PPPE-292、MIDA-851、MIDA-863、MIKR-129、MIKR-130，共 10 篇。逐篇核對片商官方作品頁：下列頁面的系列欄均未列正式名稱，站內也沒有能以同一官方系列及片商共同證實的已發布 sibling。因此保留原比較段落位置，改寫成該篇來源的選片線索與資料界線，不列其他作品連結。

- IDEA POCKET：[IPZZ-916](https://ideapocket.com/works/detail/IPZZ916)、[IPZZ-927](https://ideapocket.com/works/detail/IPZZ927)、[IPZZ-941](https://ideapocket.com/works/detail/IPZZ941)。
- S1：[SNOS-392](https://s1s1s1.com/works/detail/SNOS392)、[SNOS-399](https://s1s1s1.com/works/detail/SNOS399)。
- OPPAI：[PPPE-292](https://oppai-av.com/works/detail/PPPE292)。
- MOODYZ：[MIDA-851](https://moodyz.com/works/detail/MIDA851)、[MIDA-863](https://moodyz.com/works/detail/MIDA863)、[MIKR-129](https://moodyz.com/works/detail/MIKR129)、[MIKR-130](https://moodyz.com/works/detail/MIKR130)。

| 作品 | 原跨系列對照 | 正文漢字數（前→後） |
| --- | --- | ---: |
| IPZZ-916 | IPZZ-971 | 1091→1146 |
| IPZZ-927 | IPZZ-968、IPZZ-978 | 588→662 |
| IPZZ-941 | IDPC-006、IPZZ-970 | 1228→1356 |
| SNOS-392 | SNOS-342 | 1085→1135 |
| SNOS-399 | SNOS-360 | 388→486 |
| PPPE-292 | REBD-1063 | 936→976 |
| MIDA-851 | MIDA-785、MIAB-682 | 657→753 |
| MIDA-863 | MIDA-788 | 979→1037 |
| MIKR-129 | MIKR-123、MIKR-134 | 1079→1148 |
| MIKR-130 | MIAB-682 | 335→486 |

除比較段落外，原本依跨系列作品填寫的選片理由、FAQ 或推薦句同步改成該篇可核對的故事前提。SNOS-392 的頁面編輯標題原本直接宣稱和另一題材比較，故一併改成貼合本文的「婚約與前任重逢」。姓名、原文來源資料、官方發售日、DVD／配信片長、圖片、URL、發表狀態均未更動。未觸碰控制組、禁止項及校園／未成年待人工查明的 12 頁。

## 驗證

- 十篇均逐頁核對官方作品頁的空白系列欄，沒有以推薦作品區、相同演員、相近題材或番號推定系列。
- 正文漢字數不減；段落與標題數不減；正文不再含跨作品連結；QA SHA 與正文一致。
- `npm run content:validate`：通過，0 阻擋項；`npm run validate`：通過，含 2,620 頁建置與站內連結稽核；`git diff --check`：通過。
- 逐頁對照原文、檢查 Markdown 差異、再以正文 SHA／漢字數／保護欄位稽核作第三遍核對。`npm run lastmod:refresh` 已更新 10 篇日期；`npm run lastmod:test` 10/10 通過。
- 五項逆查：原段落仍在、標題與內文相符、跨系列連結已移除、保護頁未改、官方日期與片長未改。

其餘 F 候選留待後續逐頁核對；沒有可證實 sibling 的頁面不硬填。草稿 PR：[#397](https://github.com/yaoshengmarketing-prog/cc18/pull/397)，不合併。
