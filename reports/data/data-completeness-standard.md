# 作品與女優資料完備標準

適用於公開作品和女優資料。表中的顯示條件供後續套用。資料盤點使用目前公開作品目錄，以及公開女優目錄和人物在地化資料的聯集。

## 逐欄來源

每一項事實各自保存 `{value, source_url, verified_at, source_grade}`；C／D 級再加 `attribution: 網路公開資料整理`，不同寫法放 `variants[]`（`label` 為「又譯／另有說法」）。`source_url` 應能開到直接支持該值的頁面。FANZA 公開 API 另留 `source_product_url`，供重查確切 CID。核對日為台北日期，格式 YYYY-MM-DD，必須是合法日期且不能晚於執行日。不同來源的不同版本可各留一筆。同一欄位若官方沒寫、網站寫法又不一致：主值取最多家寫法，其他列入 `variants`（又譯／另有說法），不必為此擱置不上網。官方值與網站值矛盾時，仍以官方為主，網站寫法可列為又譯／另有說法。

| 等級 | 來源 | 用法 |
| --- | --- | --- |
| A | 本人公開官方帳號、經紀公司、片商、FANZA／DMM 官方商品頁或公開商品 API | 依下表欄位條件採用。 |
| B | 台灣展會、台灣代理商、主流媒體 | 依下表欄位條件採用並標 B。 |
| C | 有可追溯出處的百科或二手資料 | 官方沒有該欄時可上網；必須附來源網址並標 `attribution: 網路公開資料整理`。 |
| D | 論壇、社群暱稱及第三方資料站 | 官方沒有該欄時可上網；必須附來源網址，並在資料欄標 `attribution: 網路公開資料整理`。頁面顯示這句標註屬後續版面，本標準先把欄位備好。 |

## 2026-12-07 站主規則：官方優先，官方沒寫可用網站資料

1. 同一欄位以 A 級官方資料為準；官方沒寫時，可用 B／C／D 的公開網站資料補上。一家來源即可，多家寫法一致更好，不必另行證實真假。
2. 多家寫法不同時：`value` 取出現次數最多的寫法；其餘寫入同一筆的 `variants[]`，每筆附來源網址，`label` 固定為「又譯／另有說法」。
3. 凡採用 C 或 D 級（非官方網站）的欄位，必須同時具備 `source_url`、`verified_at`，以及 `attribution: 網路公開資料整理`，供日後頁面標註。本包不改版面。
4. 底線不變：不寫未成年或學生／年齡相關描述；永不收集真實姓名、住址、私人帳號、感情狀況、健康或病史。這些私人欄位仍由程式擋下。D 級不再一律禁止上網，但缺標註或來源網址仍不合格。

永不收集真實姓名、私人帳號、感情狀況、健康或病史、住址及私人聯絡方式。稽核會遞迴拒絕這類欄位（例如 `real_name`、`private_account`、`relationship`、`health`），但不會只因為 `source_grade` 為 D 就擋下。生日、身高、三圍仍優先用經紀公司或本人官方公開值；官方沒寫時，才可用已標「網路公開資料整理」且附來源網址的 C／D 資料。生日不換算年齡。

## 檔案與寫入權責

補核作品放在 `data/official-facts-extra/<ID>.json`，人物放在 `data/performer-profiles-extra/<route>.json`。各檔含 `schema_version: 1`、對應檔名的 `id` 和 `facts`。下表的每個新欄位在 `facts.<欄名>` 存一個來源紀錄陣列，日期、片長與來源皆按版本保存。既有官方檔仍是現有頁面的資料來源。新資料由稽核讀取，前台套用需按下表規則接線。

兩個既有抓取器寫入固定的 `data/official-facts` 等路徑，與補充檔分開。`refresh-page-facts` 以排他建立方式寫入缺檔的作品，已有官方檔時讀回現存資料，brief 使用該資料；需核准的既有正典更正另作明確更新。現有 `fetch-official-facts --write` 仍管理原有官方檔。補充檔亦與既有 `performer-profiles.json` 分開，避免暗中影響人物卡欄位或顯示名稱。

## 作品

| 欄位及意義 | 既有位置／新增欄位 | 來源 | 要求 | 顯示條件 |
| --- | --- | --- | --- | --- |
| 番號，作品主要識別碼 | 作品目錄 `catalog_code`、官方檔 `id`／`catalog_code` | A | 必填 | 已核對作品同一性。 |
| 番號別寫，含可證實常見誤寫 | ／`catalog_variants` | A 的品番為母值，誤寫須有可追溯證據 | 選填 | 分清有無連字號等正規化與實際誤寫；誤寫作搜尋對照。 |
| 日文正式片名 | 官方檔 `title_ja`／`title_ja` | A | 已刊官方名時必填 | 照官方作品對應版本保留。 |
| 官方中文片名 | ／`title_official_zh`（official_zh） | 明確使用中文名稱的 A | 選填 | 標示官方中文來源。 |
| 本站中文譯名 | ／`title_site_translation`（site_translation） | 原題 A，另具編輯翻譯紀錄 | 選填 | 標示本站翻譯；現有 H1、title、seoTitle、socialTitle 凍結。 |
| 來源站標題 | 評析 frontmatter `sourceTitle`／`title_source_title`（source_title） | 來源站原始紀錄；低於 A／B 的舊值按未完備計 | 選填 | 標示來源站原題；沿用既有在地化顯示資格。 |
| 演員日文官方署名 | 官方檔 `performers_ja`／`performers_ja` | A | 有掛名時必填 | 逐一保留原署名；無名或身分矛盾時留白。 |
| 演員中文名 | 人物字典 `display_name_zh_tw` 與 stable ID／`performers_zh` | 官方或 B 優先；官方沒寫時 C／D 可補，須標「網路公開資料整理」 | 選填 | 使用已核准人名，保留官方署名；網站另有寫法列入又譯／另有說法。 |
| 片商、廠牌、系列、導演 | 官方檔 `maker`、`series`、`director`、official-listings `label`／`maker`、`label`、`series`、`director` | A | 有刊時必填；系列、導演可未列 | 按各來源原欄列出，保留片商與品牌差異。 |
| 官方發售日、配信開始日 | 官方檔 `dates[]`／`official_release`、`distribution_start` | A | 對應日期有刊時必填 | 版本與日期類型分開，日期相同仍各自核實。 |
| DVD、配信片長（分鐘） | 官方檔 `runtimes[]`／`dvd_runtime`、`streaming_runtime` | A | 對應版本有刊時必填 | 按版本標記，保留官方單位。 |
| DVD 與 FANZA 品番 | 官方檔 `catalog_codes[]`／`dvd_code`、`fanza_code` | A | 對應版本有刊時必填 | FANZA 品番保存官方 CID；DVD 品番照包裝或商品欄。 |
| 片商作品頁、FANZA 商品頁 | 官方檔 `sources[]`、`official-listings/<ID>.json links[]`／`official_page`、`fanza_page` | A | 找得到時必填 | 顯示對應版本頁及核對日；保留商品頁與 API 兩種來源。 |
| 官方簡介、官方標籤 | ／`synopsis`、`tags` | A | 選填 | 清楚標示官方文字；學生／年齡用語只進待審，本包不補描述。 |
| 封面來源 | 來源檔 `cover_source_url`／`cover` | A 或有素材使用依據的 B | 顯示封面時必填 | 來源與使用依據均有紀錄。 |
| 版本差異 | 既有 `dates[]`、`runtimes[]`／`editions` | A | 有版本資料時必填 | 值含 `edition: streaming / dvd / blu_ray` 及已核實的 `date`、`date_type` 或 `minutes`。按版本列；缺值留空。 |
| 收錄於精選集／總集篇 | ／`included_in` | 明列原番號、原作或可唯一識別原作的 A | 選填 | 值保留合集番號及支持該關係的來源。 |
| 作品旗標，單體／精選集・總集篇／VR | ／`work_types` | A | 有明示時必填 | 欄值 `standalone`、`compilation`、`vr`，可依官方明示保留複數旗標。未知留白；無精選標籤不能推斷單體。 |
| 掛名狀態 | 官方檔 `performers_ja`、`performers_status`、`fetch_status`／`credit_status` | A | 官方有明確結果時必填 | `credited`／`uncredited`；讀取失敗留白，無掛名交深挖，暫不歸戶。 |

## 女優

| 欄位及意義 | 既有位置／新增欄位 | 來源 | 要求 | 顯示條件 |
| --- | --- | --- | --- | --- |
| 日文藝名、官方羅馬字 | 人物字典 `name_ja`、人物檔 `name_ja`、`name_romaji`、`name_source`／`name_ja`、`name_romaji` | A | 日文藝名有刊必填，羅馬字選填 | 按官方原文；人物顯示名維持核准值。 |
| 中文主名依據 | 人物字典 `display_name_zh_tw`、`verification_status`／`name_official_zh`、`name_tw_market`、`name_site_translation` | official_zh 必須是 A 的中文用例；tw_market 為 B；site_translation 附原名及編輯依據 | 選填 | 依核准來源分類；不從假名推漢字、不用簡繁轉換創造別名。 |
| 別名 | 人物字典 `aliases[]`／`aliases` | A 或 B 優先；官方沒寫時 C／D 可補，須標「網路公開資料整理」；既有來源標題別名保留原資格 | 選填 | 每個寫法各有出處與分類；少數寫法列又譯／另有說法。遵循 searchable、verification_status 及主名分離規則。 |
| 出道日、出道作 | 人物檔 `debut`、`debut_work`／同名 | A | 選填 | 只保留官方日期精度與作品番號，年份、月份、日不互推。 |
| 所屬事務所、專屬片商 | 人物檔 `exclusive_studio`／`agency`、`exclusive_studio` | A | 選填 | 分開列事務所及片商，期間依官方明示。 |
| 官方 X、IG、部落格 | ／`official_x`、`official_ig`、`official_blog` | 本人或經紀公司公開且能確認官方身分的 A | 選填 | 僅確定屬本人的公開帳號。 |
| 生日、身高、三圍 | 人物檔 `birth_date`、`height_cm`、`bust_cm`、`waist_cm`、`hip_cm`／同名 | 優先經紀公司或本人官方公開的 A；官方沒寫時 C／D 可補，須標「網路公開資料整理」 | 選填 | 同欄標來源；生日保留原精度（年月日或月日），身高與三圍單位 cm。 |
| 活動／引退狀態、日期、改名 | 百科 `status`、人物檔 `name_change`／`status`、`status_date`、`name_change` | A | 選填 | 按公開紀錄寫時間點與範圍；無新作或帳號停更不足以判斷。 |
| 本站作品年表 | 公開目錄 `timeline`／`timeline` | 本站已發布作品及可核對的署名與日期；外部事實依 A | 有本站作品時必填 | 依已收錄作品列年表，無署名者暫不歸戶。 |
| 人物資料來源與核對日 | 人物檔各 `source`、百科 `sources[]`／`sources` | A 或 B | 有公共事實時必填 | 每一筆字段保留來源及核對日。 |

## 作品數與更正

「本站收錄 N 部」的 N 取去重後的 `public_works` 長度。百科附設的目錄可能含外部條目，另寫「本站目錄列出 N 筆」或「刊載 N 筆資料」，以免讀者理解成她歷來總作品數。

`data/corrections/<作品 ID>.json` 格式為 `{schema_version: 1, id, correction_history: [{field, old_value, new_value, corrected_at, reason, source_url, verified_at, source_grade, attribution?, commit}]}`。C／D 級更正須有 `attribution: 網路公開資料整理`。`commit` 記 40 位原更正提交，`corrected_at` 取該更正的台北日期，`verified_at` 保留當時官方證據的核對日；兩者可以不同。版本新增與沒有可確認舊值的紀錄不列更正。

## 盤點口徑

已完備須有值、逐欄來源、合格來源級別及核對日。C／D 級還必須有 `attribution: 網路公開資料整理`。舊資料只在欄位原本有來源指標或個別可追溯證據時換算，避免用整頁來源替欄位背書。選填欄位的母體仍是全站對應實體，所以缺值數含已知不適用及未查到。精選集或 VR 依官方明示類型、標籤與原題標記識別。原題明示類型仍需可追溯的逐欄來源，才能計入完備欄位。其他作品列未分類。深挖發出前可用報告中的官方網址、API 錯誤及 CID 驗證紀錄排除已查範圍。

## 可新增的資料與內容

以下項目可繼續深挖並寫進補充檔，先不開新頁。題單模板見 `reports/data/research-question-templates.md`。來源規則同 2026-12-07：官方優先，官方沒寫時公開網站一家即可，多數決，另有說法另欄保存，非官方須標「網路公開資料整理」。

| 項目 | 資料何在 | 寫入欄位 | 對應頁面 |
| --- | --- | --- | --- |
| 女優作品年表（依發售日） | 片商或 FANZA 女優作品列表、經紀公司名單；官方沒有時可用公開目錄 | 女優補充檔 `timeline`；本站已發布作品另見公開目錄 `timeline` | 女優頁公開演藝資料／年表；先不開新頁 |
| 出道作 | 經紀公司人物頁、片商官宣、官方商品頁 | `debut`、`debut_work` | 女優頁公開演藝資料 |
| 專屬片商變遷 | 片商或經紀公司公告；官方沒有時可用公開報導 | 現行 `exclusive_studio`；變遷 `exclusive_studio_history` | 女優頁公開演藝資料 |
| 改名紀錄 | 本人或經紀公司公告；官方沒有時可用公開網站 | `name_change` | 女優頁公開演藝資料 |
| 引退／復出 | 本人或經紀公司公告；無新作或停更不足以判斷 | `status`、`status_date` | 女優頁公開演藝資料 |
| 得獎紀錄（例如 FANZA 大賞） | 主辦單位或片商公告；官方沒有時可用公開報導 | 女優或作品補充檔 `awards` | 女優頁或作品頁公開資料；先不開新頁 |
| 系列作品 | 片商或 FANZA 系列頁、官方商品頁 | 作品 `series` | 作品頁、既有系列頁（不新建頁） |
| 導演 | 官方商品頁；官方沒有時可用公開網站 | `director` | 作品頁公開資料 |
| 片商／廠牌資料 | 官方商品頁或 FANZA 欄位 | `maker`、`label` | 作品頁公開資料 |
| 番號前綴對應片商 | 片商或 FANZA 前綴說明、多家商品頁的一致標示 | 作品補充檔可註記 `prefix_maker`；全站對照表屬後續 | 作品頁資料；先不開新目錄頁 |
| 版本與精選集收錄 | 官方各版本商品頁；官方沒有時可用公開網站 | `editions`、`dvd_runtime`、`streaming_runtime`、`included_in` | 作品頁「作品公開資料」 |
| 中文片名又譯 | 官方中文用例優先；其他公開譯名列又譯／另有說法 | `title_official_zh` 及 `variants`；不改 title／H1 | 作品頁資料欄（H1／title 凍結） |
| 共演女優 | 官方演員欄優先；官方未列時公開網站一家即可 | `performers_ja`／`performers_zh`，亦可寫 `costars` | 作品頁公開資料、女優頁相關作品；先不開新頁 |
