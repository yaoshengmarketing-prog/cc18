# I 第 27 批｜人物缺欄回報

狀態：30 題共 210 格，主線原缺 210 格。本包核實 5 人、補 27 格；仍缺 183 格，草稿 [PR #380](https://github.com/yaoshengmarketing-prog/cc18/pull/380)；未合併。

- 吉高寧々（18894）：[T-POWERS 官方人物頁](https://www.t-powers.co.jp/talent/yoshitakanene/)列生日 1995-12-01、身高 155、B84/W56/H85、C 罩杯。
- 伊藤舞雪（22133）：[NAX 官方人物頁](https://official.nax-pro.com/model/56)列生日 1997-11-30、身高 160、B88/W54/H89、E 罩杯。
- 石原希望（25119）：[LIGHT 官方人物頁](https://lightpro.jp/talent/ishiharanozomi.html)列生日 2000-07-25、身高 158、B90/W58/H90、F 罩杯。
- 竹內有紀（23989）：[PREMIUM 官方人物頁](https://premium-beauty.com/actress/detail/177270)列身高 158、B83/W59/H86、D 罩杯。非官方頁有不同三圍，官方優先，未覆寫出生日期。
- 七森莉莉／七ツ森りり（25389）：[MOODYZ 官方人物頁](https://moodyz.com/actress/detail/795975)列 B89/W62/H90、F 罩杯。公開網站生日互有 1995-06-08、1995-11-11、1999-06-08 等說法，本次不填生日。

本 PR 改動 5 份 `data/performer-profiles-extra` JSON；本地凍結清單及 SHA-256 已核對。五個官方頁均已開啟逐欄閱讀；每格附 source_url、查核日與 A 級，罩杯存獨立 facts.cup，依賴 #372 契約。新增的片商人物頁只允許 `/actress/`、`/talent/`、`/model/` 路徑作 A 級測量來源，作品頁不通過。出道作和其餘人物未有充分核對，不填。

三遍檢查依序核對題單與人物 ID、JSON 與測試差異、官方頁原文與來源網址；五項反查為人物 ID、生日衝突留空、身高與胸圍單位、罩杯獨立欄、來源 URL，均無異常。`node --test tests/data-completeness.test.mjs` 的新路徑測試通過；全檔 8/9，唯一失敗為 Windows 沙箱暫存目錄硬連結 EPERM，與本次資料無關。完整 `npm run validate` 待 CI；PR 預覽與部署後截圖待審查端處理。
