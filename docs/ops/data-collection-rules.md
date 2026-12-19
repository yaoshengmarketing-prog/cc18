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
