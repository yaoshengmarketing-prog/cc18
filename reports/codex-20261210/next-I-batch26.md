# I 第 26 批｜人物缺欄回報

狀態：30 題共 210 格，主線原缺 210 格。本包核實 2 人、補 12 格；仍缺 198 格，[草稿 PR #379](https://github.com/yaoshengmarketing-prog/cc18/pull/379)，CI 待跑。未合併。

- 百田光希（28929）：[LIGHT 官方人物頁](https://lightpro.jp/talent/momotamitsuki.html)列生日 2002-08-25、身高 166、B100/W57/H89、J 罩杯。
- 河北彩花（34284）：[T-POWERS 官方人物頁](https://www.t-powers.co.jp/talent/kawakitasaika/)列生日 1999-04-24、身高 169、B87/W57/H86、E 罩杯。

本 PR 改動 2 份 `data/performer-profiles-extra` JSON；本地凍結清單及 SHA-256 已核對。兩個官方頁均已開啟逐欄閱讀；每格附 source_url、查核日與 A 級，罩杯存獨立 facts.cup，依賴 #372 契約。2/2 JSON 解析、12/12 SHA 與 URL 檢查通過。出道作和其餘人物未有充分核對，不填。

三遍檢查依序核對題單、完整 JSON、官方數值；五項反查為人物 ID、生日年月日、身高與胸圍單位、罩杯獨立欄、來源 URL，均無異常。完整 npm run validate、PR 預覽與部署後截圖待審查端處理。
