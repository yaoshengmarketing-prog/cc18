# 資料收集規矩

這份給排程、寫稿 AI 和深挖題單一起用。新作品與舊頁修補都要照它補欄位。查不到就留空，不要編造。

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
- 學生／年齡相關作品只標待審，不把這類描述寫進補充資料或公開區塊。
- 不准刪除、下架、排除任何作品；不碰 `data/editorial-exclusions`、`functions/exclusion-ids.js`，不碰 slothub。
- 受保護番號與對照組頁面不改。title、seoTitle、socialTitle、H1 凍結，既有正文漢字只增不減。
- 這是資料蒐集，不要評斷連結目的地是正版還是盜版。

## 資料寫在哪、用什麼工具

- 作品補核寫入 `data/official-facts-extra/<番號>.json`，女優補核寫入 `data/performer-profiles-extra/<路線>.json`。不要覆寫 `data/official-facts` 既有官方檔。
- 欄位與等級規則見 `reports/data/data-completeness-standard.md`。盤點與題單由 `scripts/data/data-completeness-audit.mjs`（`npm run data:audit`）產生 `reports/data/deep-research-queue.md`。
- 把題單切成批次時，用 `scripts/data/render-research-batches.mjs`，開頭規則在 `scripts/data/research-prompt-rules.mjs`。題單若再出現「必須官方」「官方署名證據」這類舊寫法，檢查會報錯。
- 匯入 GPT 主答案：女優用 `scripts/data/import-research-answers.mjs`，作品用 `scripts/data/import-work-answers.mjs`。Gemini 第二意見用 `scripts/data/merge-second-opinion.mjs` 或 `scripts/data/merge-work-second-opinion.mjs` 逐欄比對。
- 一家來源的未掛名歸屬也可以當主值，但要標「網路公開資料整理」並記下一致家數；多家衝突時多數決。官方署名證據（A／B）才把掛名狀態寫成已掛名。

## AI 查資料做法

### GPT（主答案）

- 用 Web search，推理強度選 Extra High。不要用 Deep Research 模式。
- 題單用剪貼簿一次貼整份（同一批）；它若拒答，再降級或改短問，不要為了過關改規則。
- 請它用規定表格回答，欄位要有來源網址、一致家數、另有說法。找不到就寫「找不到」。

### Gemini（第二意見）

- 目前只有 4 Hydrogen 肯回答這類題目；較高檔會拒答。
- 一次只問 3 題，題目寫短。不要一次貼整批長清單，否則它會停止上網、全部回「找不到」。
- 答案用整頁選取存檔。若 X／Twitter 網址被換成「[suspicious link removed]」，用帳號 handle 重組為 `https://x.com/<handle>`，不要把殘缺標記寫進資料。

### 怎麼合併

- GPT 當主答案，Gemini 當第二意見。
- 兩家一致：記下 agreement_count，並附上第二個來源。
- 兩家不一致：官方或較高等級當主值，另一個放「又譯／另有說法」。
- GPT 沒有而 Gemini 有的，可以直接補進去（仍要來源與標註）。
- 任何 AI 查不到就留空，不編造、不靠記憶補官方數字。
