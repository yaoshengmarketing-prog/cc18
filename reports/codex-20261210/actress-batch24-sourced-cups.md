# 人物缺欄第 24 批：已核實罩杯

核對日期：2026-12-10 至 2026-12-11。題單涵蓋 30 人；最新主線的 30 人胸圍、腰圍、臀圍共 90 格均已有資料，因此未重複匯入。下表 22 格逐格保存於 `data/performer-profiles-extra/` 的 `facts.cup`，前台「罩杯」列連回同一來源。非經紀公司／片商的公開頁標「網路公開資料整理」。

| 題號 | 人物 ID | 罩杯 | 官方來源 |
| --- | --- | --- | --- |
| 1 | 189 波多野結衣 | H | https://www.t-powers.co.jp/talent/%E6%B3%A2%E5%A4%9A%E9%87%8E%E7%B5%90%E8%A1%A3/ |
| 2 | 29025 逢澤美優 | F | https://official.nax-pro.com/model/15063 |
| 3 | 22084 美園和花 | G | https://modelz.tv/model/ |
| 5 | 26017 楪可憐 | H | https://www.t-powers.co.jp/talent/%E6%A5%AA%E3%82%AB%E3%83%AC%E3%83%B3/ |
| 7 | 41229 糸井瑠花 | G（網路公開資料整理） | https://apps-event.com/models/detail/1080 |
| 6 | 24264 松本一香 | B | https://lightpro.jp/talent/matsumotoichika.html |
| 8 | 24852 東條夏 | C | https://linx.live/model/tojonatsu/ |
| 9 | 29341 北岡果林 | E | https://mines-pro.jp/model/10970 |
| 11 | 50752 幸村泉希 | D | https://mines-pro.jp/model/11011 |
| 13 | 23693 根尾朱里 | E | https://life-promotion.com/model/neo-akari.php |
| 15 | 26761 石川澪 | B | https://alive-pro.tokyo/model/mio_ishikawa |
| 16 | 30287 木下日葵 | G | https://actenter.com/talent-list/himari-kinosita/ |
| 17 | 482 AIKA | F | https://www.t-powers.co.jp/talent/aika/ |
| 18 | 5180 森澤佳奈 | F | https://www.t-powers.co.jp/talent/%E6%A3%AE%E6%B2%A2%E3%81%8B%E3%81%AA/ |
| 19 | 21026 君島美緒 | G | https://www.t-powers.co.jp/talent/%E5%90%9B%E5%B3%B6%E3%81%BF%E3%81%8A/ |
| 20 | 22765 深田詠美 | I | https://mines-pro.jp/model/10953 |
| 21 | 28978 一色沙羅 | F（網路公開資料整理） | https://www.taxiu.net/people/isshiki-sara |
| 22 | 29381 那賀崎雪音 | F | https://pub.linx.live/contents/model/5534/ |
| 24 | 34578 善場麻美 | G | https://mines-pro.jp/model/10989 |
| 25 | 38051 日向由奈 | D | https://attractive-llc.net/model/ |
| 27 | 45988 花守夏步 | D | https://mines-pro.jp/model/11007 |
| 28 | 47793 笹倉彩 | G | https://s1s1s1.com/actress/detail/853809 |

仍未核實且未填：其他 8 位的罩杯、41229 的生日，以及 482、5180、21026 的出道作，共 12 格。第 24 批因此尚未完成；不可把本 PR 當成全批完成。

驗證：首批 8 格時 `npm run validate` 通過；追加 14 格只做靜態 JSON 與差異檢查，尚待 CI 重跑完整驗證。未新增推估值；未改動人物姓名或來源名稱。改動限資料欄位契約、人物資料前台顯示及上表 22 人的 `cup` 格。
