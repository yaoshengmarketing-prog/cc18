# 人物缺欄第 36 批：逐格來源資料

核對日：2026-12-11。本批 30 人 210 格；首包 3 人 13 格，每格附原頁 URL。草稿 PR [#392](https://github.com/yaoshengmarketing-prog/cc18/pull/392) 依賴第 24 批 #372 的 `cup` 欄位契約。

| 題號 | 人物 ID | 已核實欄位 | 來源 |
| --- | --- | --- | --- |
| 3 | 真木今日子 `cc18-tv-actor-422` | 身高 160 | [Styley 本人介紹](https://www.styley.site/performer/maki_kyouko/) |
| 11 | 本郷愛（二階堂夢）`cc18-tv-actor-47082` | 生日 1999-10-28；身高 158；胸 85、腰 53、臀 85 | [Gravidia 本人資料](https://gravidia.jp/model/1499/) |
| 15 | 新木希空 `cc18-tv-actor-47315` | 生日 2004-10-10；身高 162；胸 84、腰 56、臀 87；罩杯 E；出道作 `SONE-704`，DVD 發售日 2025-03-25 | [S1 官方人物頁](https://s1s1s1.com/actress/detail/855268)；[S1 官方出道作頁](https://s1s1s1.com/works/detail/SONE704) |

其餘 197 格留空。真木今日子來源只公布生日月日，未推測年份；本郷愛的頁面未載罩杯；兩人出道作欠番號與發售日同頁證據，均留空。新木希空的 `debut_work` 明確註記 DVD 版，避免混淆配信日。未寫私人資料，沒有推估數字。

反查：題單 ID 對照 `data/search-index-v1.json`；原頁欄位逐格核對；姓名原文未變；每格保留出處網址；空欄不填。JSON 與 diff 檢查後由 GitHub CI 做完整驗證。未合併。
