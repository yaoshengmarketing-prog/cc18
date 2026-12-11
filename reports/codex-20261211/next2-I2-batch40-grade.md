# I2 第40批官方來源等級修正

沿用 PR #394（codex/next-i-batch40-20261211）。本次只處理既有官方資料的來源等級：6人29欄追加A級紀錄，新增資料欄位0格。原B級紀錄、數值、來源網址與原查核日全部保留；原第40批補查報告與尚缺113格清單維持，PR仍為draft，不合併。

依據：docs/ops/data-collection-rules.md「片商、FANZA／DMM官方、經紀公司、本人公開官方帳號為A級」。本次六個來源均在2026-12-11重新讀取欄位，與既有值一致。

| 人物ID | 官方來源 | 校正欄位數 |
|---|---|---:|
| 54871 南えな | [ACT人物頁](https://actenter.com/talent-list/ena-minami/) | 1 |
| 54877 夏目琴理 | [E-BODY人物頁](https://av-e-body.com/actress/detail/873771) | 6 |
| 75 篠田優 | [kawaii人物頁](https://kawaiikawaii.jp/actress/detail/752079) | 5 |
| 90 風間由美 | [本人官方網站介紹欄](https://kazamayumi.com/info/) | 6 |
| 926 夢乃愛華 | [MOODYZ人物頁](https://moodyz.com/actress/detail/704203) | 6 |
| 957 白石茉莉奈 | [Attackers人物頁](https://attackers.net/actress/detail/349556) | 5 |

逐欄數值與來源見同目錄next2-I2-batch40-grade-corrections.json。生日、身高、BWH與罩杯原值均未更動，不由生日換算年齡；篠田官方未列罩杯，原公開庫罩杯未升A。渡会日菜的XCity通路來源仍為B，沒有把所有B一律升級。

驗證器只補精確E-BODY官方根網域別名與風間本人官方網站的info路徑（並要求performer_official標示）；既有官方人物頁路徑限制保留。產品頁、相似仿冒網域與本人網站其他路徑皆有拒絕測試。

## 自查

1. 對照任務：只6份人物JSON、窄驗證規則、測試與此修正報告；同步main的SDMUA-099為既有main內容，作品正文對main零差異。
2. 重讀資料：六頁人物姓名與原ID逐筆對照，官方欄位數值與原B逐項一致，沒有搬入作品簡介或私人資料。
3. 差異核對：程式證明六人原36筆fact entry逐筆完整留存；新增的是29筆相同值A級偏好紀錄，新增目標欄位0格。

反推五處：①官方域名尾綴仿冒需拒絕；②作品路徑不可冒當人物頁；③本人官方網域只允許已核info路徑且須明標官方；④舊B記錄不得刪；⑤數值、異說與查核日不得因等級修正改寫。均依測試與逐筆比對檢查。

每頁對main的公開演藝資料中文字數見next2-I2-batch40-grade-cjk.json，6頁全部持平或增加；其餘作品頁文字、段落、標題、FAQ、URL、圖片未改。未動受保護作品及未成年明示作品。

本機完整npm run validate exit0、data-completeness 9/9、lastmod:test 10/10與git diff --check已通過；最新head CI結果以最終外部報告與PR說明為準。

畫面交付：審查端待於預覽及合併後正式站各以390/1200寬全頁截圖，檢查六頁來源等級與異說、資料段是否完整及連結、橫向捲動。本PR未合併，正式站複查待合併後執行。
