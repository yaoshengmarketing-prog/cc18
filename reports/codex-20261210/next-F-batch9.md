# F 第九批：舊作品比較段落核對

## 範圍與結果

本批修訂 12 篇舊作品頁的比較段落。逐篇核對片商官方作品頁：官方系列欄未列可採認名稱，站內也沒有可同時以官方系列與片商證明的已發布 sibling。原比較段落的位置、標題數和段落數保留，改寫為各篇可核對的選片線索與資料界線；跨系列作品連結已移除。JUR-866 的來源檔另有系列原名紀錄，該來源事實仍保留在作品資料區，未拿來推定本站其他作品的官方前後作。

| 作品 | 片商官方來源 | 原跨系列對照 | 正文漢字數（前→後） |
| --- | --- | --- | ---: |
| SNOS-374 | [S1](https://s1s1s1.com/works/detail/SNOS374) | SNOS-333、SNOS-344 | 782→889 |
| MIDA-912 | [MOODYZ](https://moodyz.com/works/detail/MIDA912) | MIDA-804、MIDA-843 | 1040→1061 |
| IPZZ-971 | [IDEA POCKET](https://ideapocket.com/works/detail/IPZZ971) | IPZZ-916 | 482→549 |
| IPZZ-990 | [IDEA POCKET](https://ideapocket.com/works/detail/IPZZ990) | IPZZ-960 | 957→1008 |
| HMN-300 | [本中](https://honnaka.jp/works/detail/HMN300) | HMN-634、HMN-746 | 1033→1076 |
| HMN-777 | [本中](https://honnaka.jp/works/detail/HMN777) | PBD-530 | 874→941 |
| EYAN-221 | [E-BODY](https://www.av-e-body.com/works/detail/EYAN221) | EBWH-366、EBWH-373 | 731→776 |
| MIKR-055 | [MOODYZ](https://moodyz.com/works/detail/MIKR055) | MFYD-218、MIKR-130 | 821→890 |
| MIDV-006 | [MOODYZ](https://moodyz.com/works/detail/MIDV006) | FSDSS-686、FSDSS-789 | 1024→1067 |
| HMN-288 | [本中](https://honnaka.jp/works/detail/HMN288) | JUQ-501、PPPE-292、REBD-1063 | 1027→1104 |
| EBWH-373 | [E-BODY](https://av-e-body.com/works/detail/EBWH373) | PRIAN-055 | 1118→1221 |
| JUR-866 | [Madonna](https://madonna-av.com/works/detail/JUR866) | RKI-770、JUR-897 | 629→711 |

原本在頁面標題、短評、選片理由或資料出處引用跨系列比較的地方，亦已改成與本作相符的描述。未改姓名、來源事實、官方日期、DVD／配信片長、圖片、URL、發表狀態或轉址；未觸碰控制組、禁止項與 12 個校園／未成年待人工查明的候選 ID。

## 驗證

- 片商官方頁直接核對系列欄，未由相同演員、題材、番號或推薦作品區推定系列。
- 逐頁審閱差異，檢查正文漢字數、標題／段落數、QA SHA、保護欄位及跨作品連結；上述 12 篇均通過。
- `npm run content:validate`：0 阻擋項，原有警告數減少 1；`npm run validate`：通過，含 2,620 頁建置與站內連結稽核 0 壞鏈；`git diff --check`：通過。
- `npm run lastmod:refresh` 已更新 12 篇日期；`npm run lastmod:test` 10/10 通過。
- 五項逆查：原段落仍在、標題與內容一致、跨系列連結已移除、保護頁未改、官方日期及片長未改。

其餘候選留待後續逐頁核對；沒有可證實 sibling 的頁面不硬填。草稿 PR：[#398](https://github.com/yaoshengmarketing-prog/cc18/pull/398)，不合併。
