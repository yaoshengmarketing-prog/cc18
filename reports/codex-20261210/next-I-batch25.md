# I 第 25 批｜人物缺欄回報

狀態：30 題共 144 格，以 main 題單口徑盤點原缺 84 格。本包核實 13 人、補 35 格；仍缺 49 格，不能宣稱本批已全補完。[草稿 PR #378](https://github.com/yaoshengmarketing-prog/cc18/pull/378)；最新 head 的 CI 待跑。未合併。

- 天川そら（24396）：S1 [官方人物頁](https://s1s1s1.com/actress/detail/25115)明列 F 罩杯；獨立寫入 cup。
- 北野未奈（26181）：[LIGHT promotion 官方人物頁](https://lightpro.jp/talent/kitanomina.html)列 B92(H)，獨立補 H 罩杯。
- 釈アリス（34984）：[NAX 官方人物頁](https://official.nax-pro.com/model/14717)列 B88(E)，獨立補 E 罩杯。
- 宍戸里帆（27246）：[Mine's 官方人物頁](https://mines-pro.jp/model/10890)列生日、身高、胸圍、腰圍、臀圍、G 罩杯。出道作 MIDV-056 另依[駿河屋商品頁](https://www.suruga-ya.jp/kaitori/kaitori_detail/831002594)的「AVデビュー」標題、型番 9MIDV-056、DVD 發售日 2022-03-01；此格標「網路公開資料整理」。
- 三木環奈（41927）：[ORICON 報導](https://www.oricon.co.jp/news/2450953/full/)明列 B102（J），非官方資料以「網路公開資料整理」標註，獨立補 J 罩杯。
- 桃園怜奈（5009）：[Mine's 官方人物頁](https://mines-pro.jp/model/10788)列 B97(I)，補 I 罩杯。
- 推川悠里（1122）：[T-POWERS 官方人物頁](https://www.t-powers.co.jp/talent/%E6%8E%A8%E5%B7%9D%E3%82%86%E3%81%86%E3%82%8A/)列 B93(I)，補 I 罩杯。
- 羽月乃蒼（27862）：[T-POWERS 官方人物頁](https://www.t-powers.co.jp/talent/%E7%BE%BD%E6%9C%88-%E4%B9%83%E8%92%BC/)列 B98(I)，補 I 罩杯。
- 大槻響（72）：[T-POWERS 官方人物頁](https://www.t-powers.co.jp/talent/%E5%A4%A7%E6%A7%BB%E3%81%B2%E3%81%B3%E3%81%8D/)列生日 1988-02-21、身高 161、三圍 B87/W57/H88、E 罩杯，逐欄補六格；出道作仍缺來源。
- 神喜ミア（53377）：[FALENO 官方人物頁](https://faleno.jp/top/actress/mia_kouki/)列生日、身高與三圍；[官方出道作頁](https://faleno.jp/top/works/fns138/)明列「AV DEBUT」並核對 FNS-138。罩杯在官方人物頁未列，另依 [COCO 撮影会公開資料](https://ameblo.jp/cocophotsession/entry-12974140143.html)補 G 並標「網路公開資料整理」。
- 小野坂唯香（29888）：[T-POWERS 官方人物頁](https://www.t-powers.co.jp/talent/%E5%B0%8F%E9%87%8E%E5%9D%82-%E3%82%86%E3%81%84%E3%81%8B/)列 B95(G)，補 G 罩杯。
- 美乃雀（24460）：官方人物頁未找到可核對罩杯；依 [AV女優データベース公開資料](https://db.avjoho.com/%E7%BE%8E%E4%B9%83%E3%81%99%E3%81%9A%E3%82%81/)補 G，標「網路公開資料整理」。
- 五日市芽依（28434）：[Life Promotion 官方人物頁](https://life-promotion.com/model/itsukaichi-mei.php)列生日、身高、胸圍、腰圍、臀圍、G 罩杯；出道作未核對，不填。

本 PR 改動 13 份 `data/performer-profiles-extra` JSON；原始題單與既有欄位已對照。逐欄 source_url／查核日／來源級別齊備；罩杯使用 #372 契約的獨立 facts.cup，PR 應堆疊於 #372。原有欄位與來源紀錄保留。

三遍檢查：①對照 30 題及禁止蒐集欄位，未寫真名、地址、私人帳號或推估值；②通讀 13 份 JSON，確認欄位與來源一一對應；③逐一反查 35 筆值和日期版本。反向五查：人物 ID、罩杯是否誤存 bust note、生日是否推算年齡、出道作是否混用配信日期、非官方出處標註；均已查。新增官方欄位均已對官網原頁核對。片商人物頁原被資料檢查誤擋，已補「只接受片商人物路徑」判定及作品頁反例測試；資料合規與反例 3 項測試通過。完整 `npm run validate` 在沙箱的 hard-link 留存測試遇 `EPERM`，最新資料另跑 `npm run build` 通過（2617 頁）；最新 head 的 CI 待核。頁面預覽及部署後手機／桌機截圖待審查端處理。
