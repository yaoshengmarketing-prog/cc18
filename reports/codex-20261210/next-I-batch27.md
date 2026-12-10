# I 第 27 批｜人物缺欄回報

狀態：30 題共 210 格，主線原缺 210 格。本包核實 3 人、補 18 格；仍缺 192 格，PR 建立中；CI 待跑。未合併。

- 吉高寧々（18894）：[T-POWERS 官方人物頁](https://www.t-powers.co.jp/talent/yoshitakanene/)列生日 1995-12-01、身高 155、B84/W56/H85、C 罩杯。
- 伊藤舞雪（22133）：[NAX 官方人物頁](https://official.nax-pro.com/model/56)列生日 1997-11-30、身高 160、B88/W54/H89、E 罩杯。
- 石原希望（25119）：[LIGHT 官方人物頁](https://lightpro.jp/talent/ishiharanozomi.html)列生日 2000-07-25、身高 158、B90/W58/H90、F 罩杯。

本 PR 改動 3 份 `data/performer-profiles-extra` JSON；本地凍結清單及 SHA-256 已核對。三個官方頁均已開啟逐欄閱讀；每格附 source_url、查核日與 A 級，罩杯存獨立 facts.cup，依賴 #372 契約。3/3 JSON 解析、18/18 SHA 與 URL 檢查通過。出道作和其餘人物未有充分核對，不填。

三遍檢查依序核對題單、完整 JSON、官方數值；五項反查為人物 ID、生日年月日、身高與胸圍單位、罩杯獨立欄、來源 URL，均無異常。完整 npm run validate、PR 預覽與部署後截圖待審查端處理。
