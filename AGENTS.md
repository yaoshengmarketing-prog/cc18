## Imported Claude Cowork project instructions

## CC18 frontend localization

`data/experiments/layout-pilot-20261210.json` 名單內作品依該檔規格改 seoTitle／H1；卡片用的 frontmatter `title` 維持原值，名單外的作品頁仍凍結，作品頁的 socialTitle 沿用既有規則。

- Follow [architecture/cc18-frontend-content-localization-rules-v1.md](architecture/cc18-frontend-content-localization-rules-v1.md) for performer names and frontend titles.
- Never overwrite source facts with localized display values or infer kanji from kana.

## 一、開工前必讀

1. 先讀 `seo/CONTENT-RULES.md`（用語、官方人物資料、標題凍結），再讀 `prompts/review-writer.md` 與 `prompts/review-critic.md`。
2. 再讀 `seo/knowledge/upgrade-standard.md`、`seo/knowledge/common-mistakes.md`、`seo/knowledge/good-examples.md`、`seo/knowledge/web-sources.md`。若檔案尚未合併，合併後按此順序閱讀。
3. 再讀 `docs/ops/data-collection-rules.md`（資料收集規矩：官方優先、一家即可、多數決、底線與 AI 查法）。新作品與舊頁修補都要照它補欄位。
4. 再讀 `docs/ops/pitfalls.md`（踩過的坑、現有擋法與還缺什麼）。每次開工都要讀；能用程式擋的不要只寫在文件裡。
5. 讀 `docs/ops/standing-rules.md`（站主 2026-12-10 固定規則）。

## 交付前必讀

讀 [交付前檢查清單](docs/ops/review-checklist.md)。每個 Codex 任務完成後、交付前，必須逐項自查，並在回報中逐項列出結果。

## 合併方式（2026-11-30 站主決定；合併時機於 2026-12-03 改過）

- 所有 PR 一律用 **merge commit** 合併（`gh pr merge <N> --merge`），**不要用 squash**，也不要用 rebase。一次一包。
- 「一次一包／一次一張 PR」是指**一張一張依序合、不要同時合多張**，避免兩次合併搶同一個 main。這不是「別張 PR 開著就不能合」。舊頁補強等排程自己開的 PR（例如 `oldfix/`）由該排程的合併流程（`oldfix-merge`）處理；人工合併其他已通過條件的 PR 時，不必等那些排程 PR 關上，也**不要去動、不要代為合併**它們。
- 原因：sitemap lastmod 取自 review／official-facts 檔案的 git committer 時間；squash 會產生新時間的 commit，使 main 的 `lastmod:test` 變紅。PR 內先跑 `npm run lastmod:refresh` 並提交，用 merge commit 合併後 main 會維持一致。
- 長期方案（改用內容日期產生 lastmod）另案處理。
- 合併時機（2026-12-03 08:47 台北時間 UTC+8 起）：取消 :50–:10 時段限制。只要四把鎖全空（hourly、backfill、oldfix、editorial）、沒有進行中的 Content pipeline、PR 已是最新 main，且該 head 的 CI 綠，任何時間都可以用 merge commit 合。

## 新文章與舊頁修補的三語名稱及封面還原度（2026-12-23）

1. 新文章與舊頁修補都要核對演員的中文名、日文原名、英文羅馬拼音與常見別名（含已查證的舊藝名）。中文主名沿用既有寫法。片商、事務所及官方作品署名優先，官方缺欄時可採可追溯的公開來源；有歧異時保留可查證的其他寫法。每筆記來源網址、類型（official／public／retained_han）與台灣時間核對日期。可用有來源的假名或明示讀音做赫本式轉寫，並記錄方法及讀音來源。查不到就留空並在回報記原因，禁止從中文漢字猜日文原名或讀音，也不得捏造譯名。以原 stable actor ID 寫入 data/localization/performer-name-evidence.json，新增證據標記 scope: profile_and_search。執行 npm run search-index:build 及 npm run search-index:check，驗證兩種姓名順序都能命中。女優頁 title 與 H1 依 `seo/CONTENT-RULES.md` 的 2026-12-23 定案套用核准中文主名與日文原名。英文、假名讀音及別名留在名稱對照欄、`alternateName` 與搜尋索引。`Person.name` 及目錄主顯示名沿用既有值。別名輸出取證據的字串值。
2. 新文章與舊頁修補都要核對官方封面與同版本的官方樣品圖。說清楚女主角在正片公開畫面與封面像不像，指出可見的妝容、髮型、打光、修圖效果或其他具體差異。正文直接交代觀點，禁止加「依據樣品圖比對」之類的免責套話，也不得聲稱看過正片。沿用 data/cover-comparison-pilot.json 的 source、cover、sample、checked_at 與 note 欄位寫入可顯示的對照。核對同一版本，將版本留在該作品的來源紀錄。缺圖、讀不到或無法確認同版本時，回報缺哪個證據，保留既有已核實內容，禁止補寫推測。
3. 受保護頁維持原樣。仍可補名稱證據與搜尋索引。

## 人物資料補強的優先順序與排程驗收（2026-12-23）

人物與作品資料補強時，優先處理近 2～5 年百大與高熱度女優的個人頁及作品頁。只憑相同日文姓名不得自動合併人物。疑似重複頁維持原 stable actor ID 和網址，交站主確認後再處理，排程不得自行合併或轉址。每小時新頁和每日舊頁修補都須套用核准女優頁 title／H1 規則。規則上線後抽查排程實際產出的新頁與修補頁，記錄 title、H1、原網址和搜尋命中結果。

## 2026-12-24 第八批作品標題、待補姓名及推廣連結

- 建置時，作品頁的 `<title>`、`og:title` 與 `<h1>` 只在條件符合時自動將第一主演的完整中文主名展開為「中文名（日文原名）」。保護頁三處標題沿用原文。中日同名、缺日文名、待釐清、不可索引、已有括號或超過長度上限時，各欄沿用原文。含站名的 title 上限 60 字元，含站名的 og:title 和不含站名的 H1 各為 70 字元。編輯仍沿用既有 frontmatter、正文、搜尋索引及結構化資料規則。
- 抓片及寫稿先依 stable actor ID 查 `data/localization/performers-zh-tw.json` 與現有搜尋姓名證據，沿用已核對的寫法。建置會在更新搜尋索引後，把缺總表、缺日文原名、主名未中文化或已有待釐清標記的人物自動記在 `data/localization/pending-actress-names.json`。這份清單供補查，發布照常進行。缺證據留空，勿從假名推寫漢字。
- 站主 2026-12-24 01:10 定案，文字連結及快捷標籤須能辨識為可點，全站同步套用，含保護頁。頁首 CC18 膠囊連首頁，作品頁主按鈕、封面及正文後來源列連本片來源（缺網址時連 CC18 首頁），另開分頁並帶 `rel="sponsored noopener noreferrer"`。保留既有官方或商品資料連結，正文 Markdown 溯源過濾照舊。

## 封面還原度的五大評比核心（2026-12-24 站主定案）

封面評語聚焦觀眾最在意的「臉蛋漂不漂亮、像不像本人」。這五項取代舊規則把髮型、造型或打光當評比重點的寫法。

1. **五官輪廓**：看眼型、眼距、鼻樑、嘴型和神韻是否像同一個人。
2. **臉型與年齡感**：看下巴、顴骨、腮幫子有沒有修尖、修小，正片的輪廓是否更成熟或圓潤。
3. **膚質、美白與磨皮程度**：看原本偏黑或暗沉的膚色是否被修得特別白、皮膚細節是否磨到失真。
4. **妝感與睫毛落差**：看封面的濃妝、長而翹的睫毛，到了正片是否變成淡妝、睫毛不明顯或氣色有明顯落差。
5. **身材線條**：看身形比例，以及胸腰腿線條是否被修得誇張。

- 逐張看同版本官方封面與片內劇照，再直接寫出哪裡像、哪裡有落差。缺圖或同版本無法確認時，保留原資料並回報缺項。禁止寫「依據樣品圖比對」等免責套話，亦不得聲稱看過正片。
- 評語禁止離題講衣服花紋、配件、背景家具或室內光線冷暖。打光只有在直接交代封面修得太白等顏值落差時才值得提。
- 分數須拉開真實級距。55%～74% 可示範封面殺手榜的低分區，75%～84% 通常有可辨認的修圖落差，85%～95% 通常與本人高度接近。這些範圍供評分參考，前台仍依既有門檻分級（69% 以下落差明顯、70%～84% 微幅修圖、85% 以上高還原）。
- 封面還原度相關頁面與標題可自然使用「封面殺手」、「封面詐欺」與「封面殺手榜」。寫給搜尋引擎的直白描述只放 meta description、og:description 與 JSON-LD，不塞隱藏文字。

依 2026-12-23 站主永久規則，新增頁面功能或資料欄位上線後須同步納入每日與每小時排程規則。
