# I：女優缺欄第 39 批首輪回報

- 狀態：部分完成，草稿 PR #391（https://github.com/yaoshengmarketing-prog/cc18/pull/391）；依賴第 24 批 `facts.cup` 契約 PR #372，未合併、未上線。
- 批次 30 人已逐一對照 `data/search-index-v1.json` 的 `stable_actor_id` 與 `source_name`。本輪 18 人、76 格，各格均附完整來源網址；其餘 12 人仍缺足夠可核對來源，保持空白。
- 已填：篠崎沙帆 4 格（公開資料）、花咲ゆら 6 格（T-Powers 官方）、高山エミリ 6 格（Mine'S 官方）、希望みう 5 格（新聞出版頁）、希月あまね 6 格（T-Powers 官方）、永野紬 5 格（IdeaPocket 片商）、辰巳マリナ 6 格（公開資料；LINX 官方名單交叉確認人物身分）、美琴千緒 5 格（[公開資料一](https://findherav.com/actress/chio-mikoto)、[二](https://db.avjoho.com/category/h%E3%82%AB%E3%83%83%E3%83%97/)）、桜羽潤 5 格（[公開資料一](https://erologx.com/actress/%E6%A1%9C%E7%BE%BD%E6%BD%A4/)、[二](https://www.taxiu.net/people/sakuraba-jun)）、枢木シエル 5 格（[公開資料一](https://findherav.com/actress/ciel-kururugi)、[二](https://db.avjoho.com/category/b%E3%82%AB%E3%83%83%E3%83%97/)）、南あいり 2 格（[公開資料一](https://db.avjoho.com/category/d%E3%82%AB%E3%83%83%E3%83%97/)、[二](https://avcolle.com/av-actress-ranking/)）、風見渚月 5 格（[公開資料一](https://joyu-lab.jp/actress/kazami-natsuki/)、[二](https://findherav.com/actress/natsuki-kazami)）。
- 再補：秋瀬りり 2 格（[公開資料](https://findherav.com/actress/riri-akise)）、山田さち 2 格（[公開資料](https://db.avjoho.com/category/c%E3%82%AB%E3%83%83%E3%83%97/)）、友江めい 1 格（[公開資料](https://avcolle.com/actress/tomoemei/)）、小谷アリサ 2 格（[公開資料一](https://joyu-lab.jp/actress/kotani-arisa/)、[二](https://all-about-av-actresses.com/av-actresses/1114479)）、宇野こはる 5 格（[公開資料一](https://all-about-av-actresses.com/av-actresses/1114128)、[二](https://ranking-deli.jp/notebook/av/pref8/dep28/)）。
- 又補：むとうあやか 4 格。[本人公開說明](https://note.com/mutou_ayaka/n/ncdcefef15dbd)確認從武藤あやか改名；舊名的[活動人物頁](https://shootch.com/model/%E6%AD%A6%E8%97%A4%E3%81%82%E3%82%84%E3%81%8B)與[另一人物資料](https://findherav.com/actress/ayaka-mutou)均列身高 160、胸圍 88、臀圍 88、E 罩杯，四格標 C。兩來源腰圍分別 59／56；活動頁生日 1981-05-09，[另一來源](https://setflix.kr/service/actor/view.asp?pk=6590)則列 1981-01-01，故腰圍與生日均不填。
- 留待查證：桜坂ふうか、愛川由美、有澤まゆか、帆志科南、大野瑞季、ひなのさん、森咲りの、神田真弥、夏花まろん、清宮ななは、かたよせ萩花、若菜めあり。
- 衝突紀錄：桜坂ふうか的生日與身高在[來源一](https://www.taxiu.net/people/sakurazaka-fuka)內部前後不一致，且[來源二](https://avsrch.com/actress?production=LINX)身高另列 164 cm，暫不填。
- 桜羽潤與宇野こはる的非官方資料把生日寫為 2006-01-01，可能是預設日期；美琴千緒生日只有零星非官方記載。三人的生日均留空。風見渚月的生日在片商公開資料中未載，也留空。

## 交付前自查

1. 對照工作單：只新增本批人物補欄 JSON，沒有覆寫原始姓名、其他事實或站內頁面；12 人保留空白。
2. 逐檔重讀：18 個 JSON 的 ID、欄名、值型別與單筆來源已核對。
3. 逐筆核對：76 格均有 `source_url`；T-Powers、Mine'S 與 IdeaPocket 頁直接載有對應的生日／三圍／罩杯；非官方欄位明確標 C 或 B。
4. 反向查錯五處：人物 ID 對索引、同名來源對身分、官方數值對欄位、罩杯對官方文字、網址對來源頁，均已複核；有歧義或未載數值均不填。
5. 自動檢查：`npm run data:audit` 通過，913 作品／514 人；30 人 ID 反查通過，18 檔 76 格網址檢查通過；`git diff --check` 於提交前執行。
6. 畫面與上線後檢查：本 PR 只補資料，審查端須在預覽與合併部署後對相應人物頁做手機 390 與桌機 1200 全頁截圖並親自檢視。未合併前無正式站複查。

本批尚未完成，請勿以本首輪 PR 視為 30 人全部補齊。
