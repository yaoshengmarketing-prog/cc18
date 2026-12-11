# F35：舊作品頁「比較作品」同系列核對

狀態：[草稿 PR #425](https://github.com/yaoshengmarketing-prog/cc18/pull/425)。基底為 `main`，本批只修正 6 篇；未合併。

## 本批修改

| 番號 | 官方系列證據 | 本批處理 | 正文 CJK 字數（前→後） |
| --- | --- | --- | ---: |
| HNMG-009 | [本中單作頁](https://honnaka.jp/works/detail/HNMG009)，既存官方快照 `series_status: unlisted` | 移除 CLOT-044、MXGS-1452 的跨系列比較 | 1015→1091 |
| MBMH-097 | [FANZA 單作頁](https://video.dmm.co.jp/av/content/?id=h_460mbmh00097)，官方快照 `series_status: unlisted` | 移除 SORA-654、DDK-241 的跨系列比較及評分理由殘留 | 611→750 |
| MFYD-075 | [FANZA 單作頁](https://video.dmm.co.jp/av/content/?id=mfyd00075)，官方快照 `series_status: unlisted` | 移除不同片商作品的跨系列比較 | 917→1020 |
| MIDA-805 | [MOODYZ 單作頁](https://moodyz.com/works/detail/MIDA805)，系列欄未列 | 移除 MIDA-844 的跨系列推薦及來源註記 | 993→1028 |
| MIDA-853 | [MOODYZ 單作頁](https://moodyz.com/works/detail/MIDA853)，系列欄未列 | 移除六篇同演員跨系列推薦，改以本片敘述角度說明 | 1206→1256 |
| MIDE-974 | [MOODYZ 單作頁](https://moodyz.com/works/detail/MIDE974)，系列欄未列 | 移除 MIDA-837 的跨系列比較及官方連結 | 337→399 |

上述官方快照在 `data/official-facts/<番號>.json`，均標記 `fetch_status: read` 與 `series_status: unlisted`。其中部分官網目前無法重開，修正只使用既存官方快照與可重開的頁面；沒有把題材、演員或品番相近當成正式同系列。六篇仍保留原比較段落位置，明示目前沒有可由雙方官方單作頁核對的站內同系列作品；沒有刪段落。

## 本輪未修改

- IPZZ-967：既有段落已明示沒有可核實同系列對照，沒有跨系列站內連結。
- LOCK-019：官方快照為 `series_status: pending`、`fetch_status: unreadable`，不能宣稱官方未列系列。
- LOL-249：官方快照同為 pending／unreadable；來源又有「辣妹 JK」線索，依未成年硬規則暫停。
- MIDA-786：官方文案「為了快點長大」涉及年齡不明，依本批安全審查暫停。

本輪十篇預選中，六篇改稿、一篇原本合規、三篇待查。其他 `series_unlisted` 候選仍須逐頁核對，不能視作 F 項全部完成。

## 保護與驗證

- 六篇 `title`、`seoTitle`、`socialTitle`、其他既有事實欄位及第一個 H2 均凍結；MIDE-974 首 H2 仍提「戀人視點」，屬既有凍結標題，正文已移除跨系列比較。
- 六篇正文 CJK 字數均未下降；正文沒有 `/works/` 跨系列連結。逐篇更新 `data/review-quality` 的 `review_sha256`，以新正文全檔 SHA-256 驗算。
- 官方題名及來源描述未檢出明確未成年詞；MIDA-786、LOL-249 已另行暫停。作品原有日期、版本片長與圖像欄位未改。
- `npm run validate` 通過：2629 頁建置、內容 0 blocker、站內連結 0 broken／0 redirect；既有全站警告仍由驗證器列出。
- `git diff --check` 通過。反向抽查六篇原文對新版，確認跨系列番號與 `/works/` 正文連結均清除；QA hash、首 H2、凍結事實欄位、日期／片長、CJK 字數逐篇核對。另以「從舊頁找被刪比較」「從新頁找跨系列殘留」「從 QA 反查正文 SHA」「從官方資料反查系列狀態」「從 git diff 反查未授權欄位」五個方向複查。
- 內容提交後執行 `npm run lastmod:refresh`，920 筆 lastmod 已重算；`npm run lastmod:test` 10/10 通過。

本批僅交草稿 PR 供站主一次審核；不合併。
