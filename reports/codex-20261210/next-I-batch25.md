# I 第 25 批｜人物缺欄回報

狀態：30 題共 144 格，以 main 題單口徑盤點原缺 84 格。本包核實 6 人、補 17 格；仍缺 67 格，不能宣稱本批已全補完。[草稿 PR #378](https://github.com/yaoshengmarketing-prog/cc18/pull/378)；CI 待跑。未合併。

- 天川そら（24396）：S1 [官方人物頁](https://s1s1s1.com/actress/detail/25115)明列 F 罩杯；獨立寫入 cup。
- 北野未奈（26181）：[LIGHT promotion 官方人物頁](https://lightpro.jp/talent/kitanomina.html)列 B92(H)，獨立補 H 罩杯。
- 釈アリス（34984）：[NAX 官方人物頁](https://official.nax-pro.com/model/14717)列 B88(E)，獨立補 E 罩杯。
- 宍戸里帆（27246）：[Mine's 官方人物頁](https://mines-pro.jp/model/10890)列生日、身高、胸圍、腰圍、臀圍、G 罩杯。出道作 MIDV-056 另依[駿河屋商品頁](https://www.suruga-ya.jp/kaitori/kaitori_detail/831002594)的「AVデビュー」標題、型番 9MIDV-056、DVD 發售日 2022-03-01；此格標「網路公開資料整理」。
- 三木環奈（41927）：[ORICON 報導](https://www.oricon.co.jp/news/2450953/full/)明列 B102（J），非官方資料以「網路公開資料整理」標註，獨立補 J 罩杯。
- 五日市芽依（28434）：[Life Promotion 官方人物頁](https://life-promotion.com/model/itsukaichi-mei.php)列生日、身高、胸圍、腰圍、臀圍、G 罩杯；出道作未核對，不填。

本 PR 改動 6 份 `data/performer-profiles-extra` JSON；本地凍結清單及 SHA-256 已核對。逐欄 source_url／查核日／來源級別齊備；6/6 JSON 解析、17/17 欄位 URL 與 SHA 檢查通過。罩杯使用 #372 契約的獨立 facts.cup，PR 應堆疊於 #372。原有欄位與來源紀錄保留。

三遍檢查：①對照 30 題及禁止蒐集欄位，未寫真名、地址、私人帳號或推估值；②通讀 6 份 JSON，確認欄位與來源一一對應；③逐一反查 17 筆值和日期版本。反向五查：人物 ID、罩杯是否誤存 bust note、生日是否推算年齡、出道作是否混用配信日期、非官方出處標註；均已查。此輪新增兩格已對官網原頁核對；最新分支完整 `npm run validate` 通過（2617 頁建置、0 個 JSON-LD 推估違規、0 個站內壞連結）。頁面預覽及部署後手機／桌機截圖待審查端處理。
