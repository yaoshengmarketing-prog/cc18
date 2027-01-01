# 資料收集規矩

這份給排程、寫稿 AI 和深挖題單一起用。新作品與舊頁修補都要照它補欄位。人物資料依 `docs/ops/standing-rules.md` CC18 專屬第 3 條先挖真實資料。完全找不到任何來源時，才在頁面顯示標示「（推估）」的值，並記入 [docs/ops/estimated-numbers.md](estimated-numbers.md)。

本檔與 [docs/ops/standing-rules.md](standing-rules.md) 衝突時，以 standing-rules 為準。

## 怎麼取捨來源

1. 官方優先。同一欄位以片商、FANZA／DMM 官方商品頁或公開 API、經紀公司、本人公開官方帳號為準（A 級）。
2. 官方沒有寫時，可用非官方公開網站：百科、資料庫、論壇、販售頁、影評站、女優作品列表都可以。一家來源即可，多家寫法一致更好，不必自行證實真假。
3. 多家寫法不同時，主值採最多家使用的寫法（多數決）；其他寫法列入「又譯／另有說法」，每筆附來源網址。不必因為說法不一就擱置不上網。
4. 凡採用非官方網站的值，都要標「網路公開資料整理」，並留下來源網址與核對日。頁面上還要能看到來源家數。
5. 官方後來公布同一欄時，改以官方為主；網站寫法改列又譯／另有說法，不要刪掉。
6. 官方值與網站值矛盾時，仍以官方為主，網站寫法可列為又譯／另有說法。

## 底線（不能破）

- 不寫未成年，不把任何人寫成未滿 18 歲；生日不換算年齡。
- 不收集真實姓名、住址、私人帳號、感情狀況、健康或病史。
- 只有官方原文明寫國小、國中、中學生、高校生（含 JK／JC／JS）或未滿 18 歲的作品不寫、不派工寫，但不刪、不下架、維持原樣。「學生」「大學生」「校園風格」「制服」這類成年設定照常寫。
- 不准刪除、下架、排除任何作品；不碰 `data/editorial-exclusions`、`functions/exclusion-ids.js`，不碰 slothub。
- 受保護番號與對照組頁面不改。title、seoTitle、socialTitle、H1 凍結，既有正文漢字只增不減。
- 這是資料蒐集，不要評斷連結目的地是正版還是盜版。

## FANZA 商品資料與圖片

- 依商品服務與聯盟規則使用商品名、監督、公開演出署名等基本事實。作品主圖及官方樣品圖只採該服務允許的版本與尺寸，維持原比例，並記下官方商品網址、圖檔網址與核對日。[FANZA 圖片使用說明](https://support.fanza.jp/affiliate/article/48064)
- 商品介紹原文與使用者評論不轉載到站內。發布自己的文字時，以可核查的事實為依據。[FANZA 商品介紹與評論說明](https://support.fanza.jp/affiliate/article/48070)

## 資料寫在哪、用什麼工具

- 作品補核寫入 `data/official-facts-extra/<番號>.json`，女優補核寫入 `data/performer-profiles-extra/<路線>.json`。不要覆寫 `data/official-facts` 既有官方檔。
- 欄位與等級規則見 `reports/data/data-completeness-standard.md`。盤點與題單由 `scripts/data/data-completeness-audit.mjs`（`npm run data:audit`）產生 `reports/data/deep-research-queue.md`。
- 把題單切成批次時，用 `scripts/data/render-research-batches.mjs`，開頭規則在 `scripts/data/research-prompt-rules.mjs`。題單若再出現「必須官方」「官方署名證據」這類舊寫法，檢查會報錯。
- 匯入 GPT 主答案：女優用 `scripts/data/import-research-answers.mjs`，作品用 `scripts/data/import-work-answers.mjs`。Gemini 第二意見用 `scripts/data/merge-second-opinion.mjs` 或 `scripts/data/merge-work-second-opinion.mjs` 逐欄比對（CC18 已停用 Gemini，見下）。
- 一家來源的未掛名歸屬也可以當主值，但要標「網路公開資料整理」並記下一致家數；多家衝突時多數決。官方署名證據（A／B）才把掛名狀態寫成已掛名。

## AI 查資料做法

### GPT（主答案）

- 用 GPT 的「深入研究」去挖，要它附網址。
- 題單用剪貼簿一次貼整份（同一批）；它若拒答，再降級或改短問，不要為了過關改規則。
- 請它用規定表格回答，欄位要有來源網址、一致家數、另有說法。找不到就寫「找不到」。

### Gemini

CC18 查資料只用 GPT，不問 Gemini（Gemini 會拒答成人題目）。舊的 Gemini 合併工具（`scripts/data/merge-second-opinion.mjs`、`scripts/data/merge-work-second-opinion.mjs`）保留，但不作為新資料流程。

### 怎麼合併

- 官方來源優先。官方沒有時，可用非官方公開網站，一家來源即可。採用非官方值時標「網路公開資料整理」，並附來源網址。
- 多家一致時，記下 `agreement_count` 並附來源。非官方網站寫法不同時，以最多家使用的寫法為主值，其他列「又譯／另有說法」並附來源。
- 人物資料依 `docs/ops/standing-rules.md` CC18 專屬第 3 條先挖真實資料。完全找不到任何來源時，才在頁面顯示標示「（推估）」的值，並記入 [docs/ops/estimated-numbers.md](estimated-numbers.md)。

## 新文章與舊頁修補的三語名稱及封面還原度（2026-12-23）

1. 新文章與舊頁修補都要核對演員的中文名、日文原名、英文羅馬拼音與常見別名（含已查證的舊藝名）。中文主名沿用既有寫法。片商、事務所及官方作品署名優先，官方缺欄時可採可追溯的公開來源；有歧異時保留可查證的其他寫法。每筆記來源網址、類型（official／public／retained_han）與台灣時間核對日期。可用有來源的假名或明示讀音做赫本式轉寫，並記錄方法及讀音來源。查不到就留空並在回報記原因，禁止從中文漢字猜日文原名或讀音，也不得捏造譯名。以原 stable actor ID 寫入 data/localization/performer-name-evidence.json，新增證據標記 scope: profile_and_search。執行 npm run search-index:build 及 npm run search-index:check，驗證兩種姓名順序都能命中。可索引女優頁的 title 與 H1 使用「台灣最常用中文名（日文原名）」，中日同字時只顯示一次。Person.name 與目錄主顯示名沿用原規定。保護頁及 28 頁實驗頁在 12/29 實驗結算前維持凍結。作品頁原規定照常適用。別名輸出取證據的字串值。
2. 新文章與舊頁修補依 [封面還原度採集與評分](cover-rating-rules.md) 核對同版本官方非露骨封面及 2～3 張劇照，確認演出者已成年後才可評分。
3. 受保護頁維持原樣。仍可補名稱證據與搜尋索引。

## 人物資料補強的優先順序與排程驗收（2026-12-23）

人物與作品資料補強時，優先處理近 2～5 年百大與高熱度女優的個人頁及作品頁。只憑相同日文姓名不得自動合併人物。疑似重複頁維持原 stable actor ID 和網址，交站主確認後再處理，排程不得自行合併或轉址。每小時新頁和每日舊頁修補都須套用核准女優頁 title／H1 規則。規則上線後抽查排程實際產出的新頁與修補頁，記錄 title、H1、原網址和搜尋命中結果。

## 2026-12-24 第八批作品標題、待補姓名及推廣連結

- 建置時，作品頁的 `<title>`、`og:title` 與 `<h1>` 只在條件符合時自動將第一主演的完整中文主名展開為「中文名（日文原名）」。保護頁三處標題沿用原文。中日同名、缺日文名、待釐清、不可索引、已有括號或超過長度上限時，各欄沿用原文。含站名的 title 上限 60 字元，含站名的 og:title 和不含站名的 H1 各為 70 字元。編輯仍沿用既有 frontmatter、正文、搜尋索引及結構化資料規則。
- 抓片及寫稿先依 stable actor ID 查 `data/localization/performers-zh-tw.json` 與現有搜尋姓名證據，沿用已核對的寫法。建置會在更新搜尋索引後，把缺總表、缺日文原名、主名未中文化或已有待釐清標記的人物自動記在 `data/localization/pending-actress-names.json`。這份清單供補查，發布照常進行。缺證據留空，勿從假名推寫漢字。
- 站主 2026-12-24 01:10 定案，文字連結及快捷標籤須能辨識為可點，全站同步套用，含保護頁。頁首 CC18 膠囊連首頁，作品頁主按鈕、封面及正文後來源列連本片來源（缺網址時連 CC18 首頁），另開分頁並帶 `rel="sponsored noopener noreferrer"`。保留既有官方或商品資料連結，正文 Markdown 溯源過濾照舊。

## 封面還原度

評分、選圖、短評與標籤依 [封面還原度採集與評分](cover-rating-rules.md)。

- 封面還原度相關頁面與標題可自然使用「封面殺手」、「封面詐欺」與「封面殺手榜」。寫給搜尋引擎的直白描述只放 meta description、og:description 與 JSON-LD，不塞隱藏文字。

依 2026-12-23 站主永久規則，新增頁面功能或資料欄位上線後須同步納入每日與每小時排程規則。
