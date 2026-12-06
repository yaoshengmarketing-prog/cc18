## Imported Claude Cowork project instructions

## CC18 frontend localization

- Follow [architecture/cc18-frontend-content-localization-rules-v1.md](architecture/cc18-frontend-content-localization-rules-v1.md) for performer names and frontend titles.
- Never overwrite source facts with localized display values or infer kanji from kana.

## 一、開工前必讀

1. 先讀 `seo/CONTENT-RULES.md`（用語、官方人物資料、標題凍結），再讀 `prompts/review-writer.md` 與 `prompts/review-critic.md`。
2. 再讀 `seo/knowledge/upgrade-standard.md`、`seo/knowledge/common-mistakes.md`、`seo/knowledge/good-examples.md`、`seo/knowledge/web-sources.md`。若檔案尚未合併，合併後按此順序閱讀。
3. 再讀 `docs/ops/data-collection-rules.md`（資料收集規矩：官方優先、一家即可、多數決、底線與 AI 查法）。新作品與舊頁修補都要照它補欄位。
4. 再讀 `docs/ops/pitfalls.md`（踩過的坑、現有擋法與還缺什麼）。每次開工都要讀；能用程式擋的不要只寫在文件裡。

## 合併方式（2026-11-30 站主決定；合併時機於 2026-12-03 改過）

- 所有 PR 一律用 **merge commit** 合併（`gh pr merge <N> --merge`），**不要用 squash**，也不要用 rebase。一次一包。
- 原因：sitemap lastmod 取自 review／official-facts 檔案的 git committer 時間；squash 會產生新時間的 commit，使 main 的 `lastmod:test` 變紅。PR 內先跑 `npm run lastmod:refresh` 並提交，用 merge commit 合併後 main 會維持一致。
- 長期方案（改用內容日期產生 lastmod）另案處理。
- 合併時機（2026-12-03 08:47 台北時間 UTC+8 起）：取消 :50–:10 時段限制。只要四把鎖全空（hourly、backfill、oldfix、editorial）、沒有進行中的 Content pipeline、PR 已是最新 main，且該 head 的 CI 綠，任何時間都可以用 merge commit 合。
