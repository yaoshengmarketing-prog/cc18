# 踩坑紀錄

這份給 Codex 和本機排程相關工作「每次開工先讀」。目的不是再講一次寫稿用語，而是把我們實際踩過、會讓排程中斷、寫錯資料或誤擋作品的問題記下來，並寫清現在怎麼擋、還缺什麼。

寫稿用語、模板句、假裝看過、演員名混用等，仍以 `seo/knowledge/common-mistakes.md` 為準。本檔專記營運與資料核對的坑。

每條固定寫四段：**發生什麼**、**根本原因**、**現在怎麼擋**、**還缺什麼**。新踩到的坑要補進來；能用程式擋住的，不要只寫在文件裡。

站主底線（2026-12-02 定案，之後未改前都照這個做）：

- 排程與 Codex 不得自行排除、刪除或下架任何作品頁。被標「不碰／待審」的頁維持原樣，只是這輪不改稿。
- 不准改 `functions/exclusion-ids.js`，不准動 slothub。
- 合併只用 merge commit，不用 squash 或 rebase，一次一包（一張一張依序合，不是別張開著就不能合；排程自己的 PR 由排程合併流程處理，不要代為合併）。2026-12-03 08:47（台北時間 UTC+8）起取消 :50–:10 時段限制：四把鎖全空、沒有進行中或排隊中的 Content pipeline、PR 已是最新 main 且該 head CI 綠，任何時間都可以合。
- 正文漢字只增不減。作品頁 title、seoTitle、socialTitle、H1 沿用凍結規則。可索引女優頁依 2026-12-23 定案處理 title 與 H1。保護頁及 28 頁實驗頁在 12/29 實驗結算前維持凍結。
- 日本 IP 額度上限 US$4.75。官方資料對不上時，保留已驗證的資料，不要把錯誤結果寫進去。

---

## 2026-12-02 當天的坑

### 1. 官方資料抓到另一部作品，只記警告仍寫入（修正中）

- **發生什麼：** PR [#253](https://github.com/yaoshengmarketing-prog/cc18/pull/253) 把每小時新稿改成與舊頁相同的「寫稿前刷新」流程。審查意見指出：當片商網址指到另一部作品、或抓到的演員與來源檔對不上時，`factsAlignWithSiteWork()` 已經判定失敗，但 `scripts/editorial/refresh-page-facts.mjs` 只記一條 `align_warning:...`，資料還是會寫進 official-facts，並把 brief 標成可用。審查用測試資料重現：明明抓到的是 `OTHER-999`，卻寫進 `TEST-001`，回傳 `usable: true`。這份程式已在 17:01（台北時間 UTC+8）隨 #253 合併。當天 17:40 那輪確實用了新版，寫出的 [FTHT-375](https://jav.com.tw/works/ftht-375/) 後來是被 QA 以人物身分擋住，紀錄裡沒有「作品比對失敗」的警告，不能把那次擋稿當成這個 bug 已被觸發。18:47 另一輪已成功發布。
- **根本原因：** 新的刷新程式拿掉了舊版 `fetch-official-facts.mjs` 裡「對不上就停止寫入」的擋法；`validateOfficialFacts()` 只檢查資料格式，不管是不是同一部作品。
- **現在怎麼擋：** **修正中**（另案修改 `refresh-page-facts.mjs`）。本檔只記錄，不改那個檔。在修補合併前，寫稿與審稿時若看到 `align_warning`，應當成不可用，保留頁面上一次已核對的資料。
- **還缺什麼：** 程式要改成「作品對不上就停止寫入、brief 不可用、保留舊資料」。修好後把本條改成「已有程式擋」，並補上測試名稱。在此之前不要把對不上的結果交給寫稿流程。

### 2. DVD 版來源連結與串流版混在一起；DVD 分鐘寫進 FANZA 現代連結句

- **發生什麼：** 兩件相關的事。
  1. PR [#252](https://github.com/yaoshengmarketing-prog/cc18/pull/252)（SNOS-411、NGOD-370，至本條寫入時尚未合併）把 `data/official-facts/NGOD-370.json` 的 `sources[0]` 從 DVD 商品頁換成串流版現代網址。審查意見指出：原本 140 分鐘、2026-11-10 發售日仍指向來源編號 0，這樣會被誤算成串流版的資料；資料卡上的 DVD 連結也會消失，讀者無法核對正文提到的另一個版本。
  2. 15:13（台北時間 UTC+8）舊頁排程補 HHF-111 時，把 DVD 240 分鐘寫進帶有 FANZA 現代連結的同一句，資料卡配信版是 244 分鐘。`tests/body-runtime-alignment.test.mjs` 因而變紅，當輪檢查失敗，頁面已還原並改列人工名單，未開 PR。同一輪 TIKB-226 也沒過；再往前 14:13 的 MUDR-397 同樣是 `official-facts:test` 失敗。
- **根本原因：** 更新串流版資料時，覆寫了既有 DVD 來源，而不是另外追加一筆。正文把兩個版本的分鐘數和現代連結寫在同一行，檢查會把那一行的分鐘數當成配信版。
- **現在怎麼擋：**
  - 已有程式擋（不等分鐘數時）：`npm run official-facts:test` 裡的 `tests/body-runtime-alignment.test.mjs`（`findBodyRuntimeMismatches` / `findCopyRuntimeMismatches`）。HHF-111 就是被這項擋住的。
  - 本 PR 新補：即使 DVD 分鐘剛好等於配信版，現代 FANZA 連結句裡只要同時出現「DVD 版／官方頁片長」，同樣判定失敗，避免兩個版本混在同一行卻因數字相同而漏掉。
  - 人工規則：DVD 來源網址與核對日要保留，新查到的串流／API 來源另外追加。#252 尚未合併前，不要用它的資料覆寫 DVD 連結。
  - 本 PR 亦修正已上線的 [MIDA-771](https://jav.com.tw/works/mida-771/) 常見問題：同一句同時提到 FANZA 與「DVD 版片長為 120 分鐘」，既有檢查認不出標籤，official-facts:test 在 main 上已變紅。改寫成「DVD 版 120 分鐘的片長」，漢字數不變。
- **還缺什麼：** #252 要把 DVD 來源連結補回去，與串流版分開，不必重查整篇。建議再補一道 official-facts 檢查：若某筆片長或日期的 `source` 指向串流網址，卻寫的是 DVD 版資料，直接失敗。本檔不動 `refresh-page-facts.mjs`。

### 3. Windows 清暫存資料夾遇到 EBUSY，hourly 當掉且沒寫 END

- **發生什麼：** 12 月 2 日 11:40（台北時間 UTC+8）那輪已寫完 [MGMQ-173](https://jav.com.tw/works/mgmq-173/)，但清理暫存工作樹時 Node 丟出未捕捉的 `EBUSY: resource busy or locked, rmdir ...\cc18-one-work-9JM7XY\repo`，行程中斷，`run-20261202-114001.log` 沒有 `END`。當天稍早 06:40、07:40 也出現過同樣錯誤。因為紀錄沒有正常結束，12:13 的舊頁排程依規定讓路，沒有開跑。
- **根本原因：** `scripts/canary/isolation.mjs` 的 `removeCleanWorktree`（以及 bootstrap 的 `finally`）在 `git worktree remove` 之後直接刪暫存目錄。Windows 上若還有程序占用該資料夾，`rmdir` 會丟 EBUSY，把已經完成的寫稿流程一起打斷。
- **現在怎麼擋：** 已有程式擋。PR [#248](https://github.com/yaoshengmarketing-prog/cc18/pull/248) 已於 13:50（台北時間 UTC+8）合併：新增 `scripts/lib/remove-temp-tree.mjs`，遇到 EBUSY／EPERM／ENOTEMPTY／EACCES 先間隔重試，仍失敗就把目錄改名為 `.stale-*`，只記 log、不丟錯；並 `git worktree prune`。`local-codex-bootstrap.mjs` 內有同樣邏輯。相關測試：`remove-temp-tree`、`canary-isolation`、`local-codex-bootstrap-package-manager`。當天 15:40 那輪已正常寫出 `END exit=0`。
- **還缺什麼：** 暫無必須再補的程式擋。殘留的 `.stale-*` 目錄可之後再人工清理，不要在排程進行中強刪占用中的資料夾。

### 4. backfill 抓候選逾時

- **發生什麼：** 舊作補收在選候選作品時，抓 cc18.tv 列表可能跑很久，單一連線卡住時整輪選片不會結束，後面的排程或鎖會受影響。
- **根本原因：** `select-actress.mjs` 原本沒有整輪時間上限，也缺少單次請求逾時。
- **現在怎麼擋：** 已有程式擋（本機腳本，在 `C:\Users\User\cc18-ops\backfill\select-actress.mjs`，不在 repo 排程時刻設定裡）。2026-12-02 加上整輪最多 300 秒（可用 `--max-seconds` 或環境變數 `CC18_SELECT_MAX_SECONDS`）；到時會把進度存進 work cache 與 partial 檔並正常結束，下一輪接續。每個請求另有 20 秒逾時。partial 檔不會被當成完整候選快取。
- **還缺什麼：** 這份上限在本機 ops 腳本，不在 git repo。若之後重裝排程，要把這段一併帶過去。不必因此改 :52 或其他排程時刻。

### 5. OldFix 連續失敗寫出 AUTO_STOP

- **發生什麼：** 15:17（台北時間 UTC+8）舊頁排程寫出 `AUTO STOP ... oldfix-run exit=3 (consecutive failures=2)`，排程暫停。連續兩輪全套檢查失敗：14:13 的 MUDR-397（`official-facts:test` 失敗，頁改人工名單），以及 15:13 的 TIKB-226／HHF-111（見第 2 條）。STOP 檔後來在 15:20 改名保留為 `STOP.resolved-20261202-1517-hhf111-runtime-alignment`，連續失敗計數歸零，並換上新版 prompt 與刷新流程。
- **根本原因：** `run-oldfix.ps1` 連續兩次 `oldfix-run` 非零結束（例如 exit=3）就寫 STOP，避免帶病繼續改稿。這是保護機制，但失敗原因當時是片長寫法（第 2 條），不是系統死掉。
- **現在怎麼擋：** 已有程式擋。連續失敗滿 2 次仍會寫 STOP，必須人工看過原因、改名保留、把 `consecutive-failures.txt` 歸零後才恢復。單頁檢查失敗時，該頁會還原並改列人工名單，不開有問題的 PR。
- **還缺什麼：** 人工規則。STOP 只改名、不刪除。不要為了趕工而關掉這道閘門。若同一類檢查反覆讓兩輪都失敗，應先修稿或修檢查，再恢復排程。

### 6. QA 擋下 invented_performer_identity（FTHT-375，17:40）

- **發生什麼：** 17:40（台北時間 UTC+8）那輪寫 [FTHT-375](https://jav.com.tw/works/ftht-375/) 時，`scripts/editorial/qa-draft.mjs` 以 `invented_performer_identity`（`IDENTITY_INVENTION`）擋下，草稿未送發布，該輪 `END exit=1`。來源檔當時沒有演員欄，官方刷新則核到日文署名相月菜緒、八森わか菜、音羽美鈴。18:47 另一輪重寫後通過，已發布（commit `5cd3bda5dee4ebd84bd755f4c53ac9968f4a5130`）。
- **根本原因：** 審稿禁止發明未核准的人物身分。來源沒有已核准的繁中顯示名或來源人物原名時，不得自行翻譯或升格別名當主要名稱。17:40 的擋稿有效；不應把草稿強行重送。
- **現在怎麼擋：** 已有程式擋。`qa-draft` 的 `invented_performer_identity` 為 BLOCK，檢查失敗就不會發布。寫稿規則：人物主要名稱優先用已核准繁中顯示名；沒有核准名時，用來源人物關係中的原名，官方日文名若已核對可並列。
- **還缺什麼：** 寫稿端可再提醒「沒有核准中文名就沿用已核對的官方日文署名，不要自行音譯」。這不是放寬 QA，是讓第一稿少踩同一道擋。

### 7. 內容篩選過嚴，一度擋掉 500 多頁

- **發生什麼：** 整理舊頁待補名單時，曾用偏寬鬆的關鍵詞（學生、校園、制服、親屬、強迫等）把 600 多頁裡的 500 多頁挑出來暫緩。站主明確反對，並定案：只有官方原文明寫國小、國中、高中學生（日文：小学生、中学生、高校生；JK＝女子高生也視為高中）的作品才不碰。目前不碰的是 WAAA-699、CEAD-763、ORECS-725 共 3 部。其餘含人妻、女教師、OL、護士、校園風格、親屬或強迫設定的頁，一律照常補。被標不碰的頁維持原樣，不刪除、不下架。
- **根本原因：** 篩選範圍寫得比站主底線寬，又把「暫緩」幾乎做成大規模停工。這不是程式自動下架，但是人工／腳本過濾過嚴。
- **現在怎麼擋：** 人工規則，已寫進舊頁名單。`C:\Users\User\cc18-ops\oldfix\queue.json` 的 `skip_user` 只留上述 3 個番號；`hold_grok` 已清空，並註記 13:55（台北時間 UTC+8）已把其餘頁放回待補池。`select-actress.mjs` 對官方字面寫明國中／小學／中學生／未滿 18 的作品只標 `pending_minor`，不從站上排除。
- **還缺什麼：** 建議補一道「只讀不改」的名單檢查：`skip_user`（或之後若把不碰名單納入 repo）不得自行擴大到這 3 部以外；擴大必須由站主核准。檢查可以報警，但不得刪頁或改 `functions/exclusion-ids.js`。在此之前，任何人開工都不得以「看起來敏感」為由再把作品移出待補池。

### 8. UDN 密碼過時、超過 3 天要重新登入；張貼曾自行跳過題材；發文頁 404

- **發生什麼：** 要用 UDN 部落格 rty05845 轉貼時，密碼庫裡的舊密碼登入失敗；帳號超過 3 天沒登入，也要重新登入。另外，排程曾因標題或簡介較為露骨而自行跳過若干篇（包括 SNOS-345、DFE-118、MGMQ-173、MIDA-387）。發文時還遇到過 `/manage/article/new` 回 404，不是當下可用的發文入口。
- **根本原因：** 外部平台的登入狀態、密碼庫與後台路徑都會過期或變更；題材過濾是排程自己加的，不是站主指示。
- **現在怎麼擋：** 目前仍是人工規則。密碼要由站主在密碼庫更新（只有站主能改）。登入超過約 3 天失效時，要請站主再登一次，不能把帳密寫進對話或 repo。題材上，除第 7 條那 3 部不碰外，UDN 不再因題材自行跳過，只把標題和介紹寫乾淨。發文前先確認實際可用的後台網址，不要死守舊路徑。
- **還缺什麼：** 建議登入失敗或發文頁 404 時直接停止並寫清楚原因，不要默默跳過。不要在程式裡寫死可能會變的後台路徑而不做偵測。帳密不得入庫以外的任何檔案。

### 9. Grok Bot 額度用完，排程中斷

- **發生什麼：** 12 月 2 日晚上，Grok Bot 每週額度用完，原定 22:00（台北時間 UTC+8）的 UDN 張貼沒跑成，改新稿寫法的後續工作也一度中斷。額度約在每週三 23:42（台北時間 UTC+8）重置。本機 Codex 排程用的是另一份額度，不受這次中斷影響，仍照常跑。
- **根本原因：** 依賴 Grok Bot 當下額度的工作，沒有「額度不足就改期並明白告知」的固定處理，容易讓人以為本機排程也停了。
- **現在怎麼擋：** 人工規則。額度用完時先說明是哪一份額度、本機 Codex 是否仍在跑，並改到重置後再做。不要把 Grok Bot 額度與本機 Codex 額度混為一談。
- **還缺什麼：** 建議在依賴 Grok Bot 的本機排程開頭先看額度；不足就寫「改期」、正常結束，不要中途默默失敗。重置時間若有變動，以用量頁為準。

### 10. 合併時段與 merge commit 規則

- **發生什麼：** sitemap 的 lastmod 取自作品頁／official-facts 檔案的 git committer 時間。若用 squash 合併，會另產生一個新時間的 commit，main 上的 `lastmod:test` 就會變紅。若在 :17（GitHub Content pipeline）或 :40（本機寫新稿）、或 backfill 鎖還在、或 publish 還在跑時合併，容易撞上檢查或發布。
- **根本原因：** lastmod 目前跟 git 時間綁在一起；站內又有固定的整點作業。
- **現在怎麼擋：**
  - 已有程式擋（本機自動合併）：`C:\Users\User\cc18-ops\oldfix-merge\run-merge-gate.ps1` 每小時 :51 與 :01 各檢查一次，只合併 `oldfix/` 開頭的已開 PR，一次一份，而且必須在 :51–:59 或 :00–:10、四把鎖都空、沒有進行中或排隊中的 Content pipeline、CI 全綠、可合併，才用 merge commit 合併。
  - 人工規則（所有 PR，含非 oldfix）：見 `AGENTS.md`「合併方式」。用 `gh pr merge <N> --merge`，不要 squash、不要 rebase，一次一包（一張一張依序合、不要同時合多張；不是別張開著就不能合）。舊頁排程（`oldfix/`）的 PR 由 `oldfix-merge` 處理，人工不要去動或代為合併，也不必等它關上才能合其他已通過條件的 PR。2026-12-03 08:47（台北時間 UTC+8）起取消 :50–:10 時段限制；四把鎖全空、沒有進行中或排隊中的 Content pipeline、PR 已是最新 main 且該 head CI 綠，就可以合。PR 內先跑 `npm run lastmod:refresh` 並提交。
- **還缺什麼：** GitHub 端沒有強制禁止 squash 的規則，人工合併時仍可能按錯。建議在 repo 設定「只允許 merge commit」（這要站主在 GitHub 開，本檔不擅自改設定）。本機 `oldfix-merge` 自動閘門目前仍只在 :51 與 :01 檢查，排程時刻不擅自改。長期方案是改用內容日期產生 lastmod，另案處理。

---

## 更早已確認的重大問題

下列是 git 紀錄與先前修復裡已能核對的問題，一併列入，避免再犯。

### 11. squash 合併讓 lastmod 檢查變紅

- **發生什麼：** 多個 lastmod 後續 PR（例如與 squash 後時間不一致有關的修復）都是同一類問題：PR 在分支上已刷新 lastmod，squash 進 main 後時間對不上，`npm run lastmod:test` 變紅。
- **根本原因：** 與第 10 條相同，lastmod 取 git committer 時間。
- **現在怎麼擋：** 已有程式擋 `tests/work-lastmod.test.mjs`（`npm run lastmod:test`）；合併方式見第 10 條與 `AGENTS.md`。
- **還缺什麼：** 同第 10 條，GitHub 端尚未強制 merge commit。

### 12. 把不同日期混成一個「發行日」（CNSTV-044 等）

- **發生什麼：** PR [#232](https://github.com/yaoshengmarketing-prog/cc18/pull/232)、[#233](https://github.com/yaoshengmarketing-prog/cc18/pull/233) 修正 CNSTV-044 等頁把來源檔日期、官方發售日或配信日寫成同一個「發行日」，或用其中一個覆蓋另一個。標題用詞也曾一併修正。
- **根本原因：** 同一部作品常有多個日期，類型不同，不能互相取代。
- **現在怎麼擋：** 人工規則見 `seo/knowledge/common-mistakes.md` 第 10 點；相關頁已修正。寫稿須按版本與日期類型分列；類型尚未核實時，保留原值並標「日期類型待確認」，不要猜。
- **還缺什麼：** 沒有單獨一項「正文不得把兩種日期寫成同一個發行日」的全站掃描。若再補，應只報警、不自動改稿。

### 13. 舊式 DMM 連結仍可點，或與已核實的現代 FANZA 連結並存

- **發生什麼：** PR [#235](https://github.com/yaoshengmarketing-prog/cc18/pull/235)、[#244](https://github.com/yaoshengmarketing-prog/cc18/pull/244) 處理「只有現代 FANZA 商品頁可點」、以及把正文裡的舊式 DMM 連結改成已核實的現代連結。
- **根本原因：** 舊連結失效或格式過時，讀者點了核對不到資料；若與新連結混用，也容易把舊版片長算到新頁上（與第 2 條相連）。
- **現在怎麼擋：** 已有程式擋。外連規則在相關 outbound 檢查；片長對齊見 `tests/body-runtime-alignment.test.mjs`。沒核實過的舊連結不要當成可點的正版來源。
- **還缺什麼：** 新稿若再寫入未核實的舊式 DMM 連結，依既有檢查處理。不要為了「有連結」而改回舊網址。

### 14. 抓取失敗就把上次已核實的資料清掉

- **發生什麼：** FANZA 或片商頁這次讀不到時，有過把上次已核實的片長、發售日或導演改成空白的情況。見 `seo/knowledge/common-mistakes.md` 第 13 點。
- **根本原因：** 把「本次沒讀到」當成「官方已沒有這筆資料」。
- **現在怎麼擋：** 人工規則：標「本次未能讀取」，保留上次已核值與查核日，等下次讀到再更新。第 1 條修好後，對不上的結果也應走同一原則。
- **還缺什麼：** 建議在 official-facts 寫入時加檢查：本次 `unreadable` 或對不上時，不得把上次已核實的關鍵欄位改成空值。這會碰到正在修改的刷新程式，本 PR 不改那個檔，只列為建議。

### 15. 把單次發布逾時當成整輪失敗，寫入 backfill STOP

- **發生什麼：** 2026-12-02 01:52（台北時間 UTC+8）前後，MNGS-089 的單作品發布在正式站驗證時 `fetch` 逾時，D1 轉為 retry；該輪 2 部完成 Editorial、1 部發布失敗，錯誤率被算成 50%，超過 20% 自動停止門檻，於是寫入 STOP。該 STOP 後來改名為 `STOP.resolved-20261202-0215-publish-timeout-not-round-error`，認定這不是整輪寫稿失敗。
- **根本原因：** 暫時性的網站驗證逾時，被自動停止規則當成內容品質或流程錯誤。
- **現在怎麼擋：** 已有部分程式／流程擋。確認是連線逾時後，STOP 改名恢復，不把這種情況計入需停工的「連續寫稿失敗」。網路抓取失敗的重試與「不計入連續失敗」也已在 12 月 2 日的 backfill 腳本註記。
- **還缺什麼：** 建議自動停止規則把「正式站驗證逾時／D1 retry」與真正的稿件或檢查失敗分開，避免再因單次網路逾時停掉整輪。

### 16. 用錯編碼讀檔，誤判成亂碼

- **發生什麼：** 本機 ops 腳本若用 Windows PowerShell 5.1 預設編碼讀 UTF-8 檔，會看成亂碼，曾因此寫出 STOP（後來改名 `STOP.resolved-20261130-0900-false-mojibake`）。檔案本身是正常的 UTF-8。
- **根本原因：** PowerShell 5.1 的 `Get-Content` 預設不是 UTF-8。
- **現在怎麼擋：** 人工規則，已寫在 backfill 流程說明：`.mjs`、`.json`、`.csv`、`.txt` 都以 UTF-8（無 BOM）為準；讀檔用 node `fs.readFileSync(path, 'utf8')` 或 `Get-Content -Encoding UTF8`。不要一看到「亂碼」就停排程或改檔。
- **還缺什麼：** 本機腳本若還有未註明編碼的讀檔，應改掉。這不在本 PR 範圍。

---


### 17. GitHub Actions 的 CI 沒有立刻建立 run，又無法手動重跑

- **發生什麼：** PR [#260](https://github.com/yaoshengmarketing-prog/cc18/pull/260) 開出後，前兩次提交（`07f40e7b`、`3ac90c7d`）都沒有對應的 `ci.yml` run。同時間 [#253](https://github.com/yaoshengmarketing-prog/cc18/pull/253)、[#254](https://github.com/yaoshengmarketing-prog/cc18/pull/254) 等已開 PR 有跑 CI。Cloudflare Pages 有跑。`ci.yml` 的觸發條件是 `push`（只限 main）和 `pull_request`（沒有 paths 過濾、沒有限制 types），workflow 是啟用的，repo 沒有 ruleset 或 branch protection；這個 PR 不是 fork、可合併、沒有寫 skip ci。後來空提交 `e9c9680e` 才在 2026-12-03 00:46 與 00:49（台北時間）各排進一次 CI，兩次都在 `movie-cards:postbuild` 失敗。另外，用 GitHub API `/actions/runs?head_sha=` 查同一個 SHA 會回 `total_count: 0`，但 `gh run list --workflow=ci.yml` 看得到 run，查詢方式本身也會誤判。稍後 [#262](https://github.com/yaoshengmarketing-prog/cc18/pull/262) 在同一場事故期間開出，則完全沒有 `ci.yml` run。
- **根本原因：** 2026-12-02 16:26 UTC（台北時間 12 月 3 日 00:26）起，GitHub Status 發生「Incident with Webhooks and Actions」（https://www.githubstatus.com/ ，短網址 https://stspg.io/1vhl5mtky7g3）。Actions 一度是 major outage，官方說明部分 workflow run 可能延遲或根本無法啟動；Webhook 與 Pull Requests 也降級。這不是帳單或額度用完：cc18 是公開 repo，Actions 權限是開啟的，`ci.yml` 仍是 active；同一時段用 `workflow_dispatch` 觸發的 Content pipeline 仍能跑完（例如 01:44–01:49 台北）。帳單查詢 API 對這個帳號回 404 或需要額外 `user` 權限，沒有改過任何帳單或設定。另外 `ci.yml` 原本沒有 `workflow_dispatch`，事故期間就算想手動補跑也會被預設分支上的舊檔擋住（嘗試時回 422）。空提交在事故較早階段曾觸發過 #260 的 run，但 #262 在 01:39 以後開出時，開 PR、空提交、關閉再開與 force-push 都沒有建成 `ci.yml` run。事故被官方標為恢復後，仍有漏跑：2026-12-03 02:46（台北時間 UTC+8）寫進 main 的 FNS-273（`e7c9d514`）沒有自動建立 `ci.yml` run；02:48 把這次發布同步進 #260 的 merge commit `1723f72e` 也沒有自動 CI。02:58 用 `gh workflow run ci.yml --ref docs/ops-pitfalls-20261203` 手動補跑，run 46945798350 約 2 分鐘後通過。
- **現在怎麼擋：** 本項已隨 [#260](https://github.com/yaoshengmarketing-prog/cc18/pull/260) 於 2026-12-03 03:02（台北時間 UTC+8）合併進 main，`workflow_dispatch` 已在預設分支生效。若 CI 沒自動出現，可用 `gh workflow run ci.yml --ref <branch>` 手動重跑，或再推一個空提交。合併前對 PR 分支做的手動 dispatch 也已成功（見上）。查有沒有 run 時不要只看 `/actions/runs?head_sha=`，改用 `gh run list --workflow=ci.yml` 或依分支過濾。若還沒有 GitHub 的 validate 檢查，要把 `ci.yml` 裡的步驟在本機對最新 main 全部跑過，並確認 Cloudflare Pages 綠、四把鎖空、沒有進行中的 Content pipeline，才能用 merge commit 合併；不能只看 Cloudflare Pages 綠。GitHub CI 若有跑且是紅的，就不要合。
- **還缺什麼：** 手動 dispatch 已在 2026-12-03 02:58（台北時間 UTC+8）對 #260 當時的 head `1723f72e` 驗證成功（run 46945798350）。GitHub 端仍無法保證每則 pull_request 或 push 事件都會立刻排進 run；事故結束後若自動 CI 沒出現，就手動補跑。

### 18. main 上既有作品檢查變紅，會卡住其他本來無關的 PR

- **發生什麼：** 2026-12-03 凌晨，`movie-cards:postbuild` 對 `cc18:START-665` 報「Visible performer links disagree with typed relations」。[#260](https://github.com/yaoshengmarketing-prog/cc18/pull/260) 沒改過這部作品，本機與 GitHub CI 都因此變紅；同時間 [#254](https://github.com/yaoshengmarketing-prog/cc18/pull/254) 等已開 PR 的 CI 也因同一個錯誤失敗。稍早同一晚，main 上的 MIDA-771 官方片長對不齊也曾讓多個 PR 的 official-facts 檢查變紅。
- **根本原因：** `ci.yml` 會對整個工作樹做 postbuild／official-facts，不限本 PR 改了哪些檔。hourly 或 Content pipeline 把有問題的頁面寫進 main 後，後續所有要合進 main 的 PR 都會紅。
- **現在怎麼擋：** 合併前若看到這類與本 PR 無關的紅燈，不要把該 PR 合進去。要先單獨修好 main 上那部作品（或確認修復已在同一個 PR 裡），再重跑檢查。
- **還缺什麼：** 還沒有「main 剛發布後自動重跑 CI、紅了就停排程合併」的專門守門。`START-665` 的出演連結已在 [#262](https://github.com/yaoshengmarketing-prog/cc18/pull/262) 修正，並於 2026-12-03 02:07（台北時間 UTC+8）合併。

### 19. 官方演員名單把多人連寫收成一筆，頁面連錯人，CI 的出演連結檢查變紅

- **發生什麼：** 2026-12-03 凌晨，`movie-cards:postbuild` 對 `cc18:START-665` 報「Visible performer links disagree with typed relations」。官方資料只有青空ひかり、森あやみ兩人，但 `data/official-facts/START-665.json` 的 `performers_ja` 還多了一筆把兩人連寫的「森あやみ 青空ひかり」。頁面用 `namesMatch` 把這整段連到青空光（兩字「青空」重合），青空光的可見連結變成 4 個，超過允許的 2–3 個。關聯表本身沒有把人認錯。已在 [#262](https://github.com/yaoshengmarketing-prog/cc18/pull/262) 刪掉該筆連寫，並在官方資料驗證加上守門。
- **根本原因：** 抓官方演員欄時，可能同時收下「多人連寫的原始欄位」和拆開後的個別名字。連寫字串若與本站常用名部分重合，就會掛到錯誤的演員頁。
- **現在怎麼擋：** `validateOfficialFacts` 會拒絕「只是把其他名字用空白連成一筆」的 `performers_ja` 項目；本機與 CI 的 official-facts 檢查會擋下來。
- **還缺什麼：** 沒有改抓取程式（`refresh-page-facts.mjs` 當時另有工作在改）。若抓取端又寫出連寫，守門會擋，但仍要人工把名單改回官方的個別名字。

### 20. 「既有官方頁」片長標注正則把三位數分鐘截成兩位

- **發生什麼：** FNS-275 正文寫「既有官方頁資料記錄的版本片長為 105 分鐘」，並在同一句提到 FANZA 配信 109 分鐘。檢查把 105 誤判成「寫成 FANZA／商品頁所列」。追查後發現 `LABELED_OFFICIAL` 的前綴 `[^。\n]{0,20}` 會吞掉「105」的首位「1」，只標到「05」，105 就變成未標注分鐘。
- **根本原因：** 正則前綴太貪心，又允許數字被吃進前綴，三位數（100 以上）的官方頁分鐘容易只剩後兩位。
- **現在怎麼擋：** 前綴已改成 `[^。\n\d]{0,20}`，不能吞數字；並有單元測試確認 105 會完整標到。FNS-275 正文把官方頁 105 與 FANZA 109 拆成兩句，漢字數不變。
- **還缺什麼：** 舊稿若仍把官方頁分鐘和 FANZA 寫在同一句，且標注格式不符，仍可能被抓。寫稿時官方頁與配信版分鐘應分句、並用已規定的標注句式。

### 21. hourly 在合併準備中途把新頁寫進 main，讓本來已綠的檢查再變紅

- **發生什麼：** 準備合併 [#262](https://github.com/yaoshengmarketing-prog/cc18/pull/262) 時，本機檢查已對當時的 main 全綠。01:40（台北時間 UTC+8）的 hourly 接著跑完，01:44 派出 Content pipeline，01:48 把 FNS-275 寫進 main。這部新頁又踩了第 20 條的片長標注問題，#262 必須 rebase 並一併修正，才過得了 official-facts。01:50 窗口因此錯過。
- **根本原因：** `ci.yml` 會對整個工作樹做 official-facts 與 postbuild，不限本 PR 改了哪些檔。hourly 或 Content pipeline 在合併窗口前把有問題的新頁寫進 main，已開 PR 都會被連帶變紅。
- **現在怎麼擋：** 合前必須再確認 main 有沒有新的 publish 提交；有就先把 PR 更新到最新 main，等 CI 綠再合。四把鎖還在或 Content pipeline 還在跑時不要合。
- **還缺什麼：** 還沒有「main 剛發布後自動重跑 CI、紅了就暫緩合併」的專門守門。


### 22. 背景工作跑太久，容易被中斷，變更還沒提交就沒了

- **發生什麼：** 2026-12-02 到 12-03 夜間，多個長時間執行的工作（補官方資料、寫踩坑紀錄、修「作品比對失敗仍寫入」、UDN 補發等）做到一半被中斷。下一次開工又要重抓現況，已經改好但還沒提交的內容可能就此沒了。
- **根本原因：** 單一工作包太大，又等到整包做完、檢查或合併前才一次提交；背景工作沒有在每個可獨立檢查的小步驟結束時入庫。
- **現在怎麼擋：** 人工規則。長指令丟背景跑；每做完一個可獨立檢查的小步驟就提交並推送（例如：先寫紀錄、再補檢查、再同步 main）。不要等整包做完才第一次提交。
- **還缺什麼：** 沒有程式能阻止工作被中斷。之後若再派長工作，工單本身就要寫明「小步提交」。


### 23. 官方演員欄把署名與「現用名（署名）」或括號別名並列，同一人連結超過上限

- **發生什麼：** 2026-12-03，HMN-746、HMN-634 的 official-facts 同時列出「美谷朱音」與「美谷朱音（美谷朱里）」。後來 backfill 又寫入 HMN-506、HMN-300、DASD-947、HND-926，改成並列「美谷朱里」與「美谷朱音（美谷朱里）」。`movie-cards:postbuild` 因此變紅（同一位演員的可見連結超過 2–3 條）。main 的每小時發布當下看起來沒問題，是因為那些發布根本不跑這項檢查。
- **根本原因：** 寫入端只用字串完全相等來合併演員名。FANZA 常送來「現用名（官方署名）」或「官方署名（別名）」，與片商官方署名不是同一串字，就被當成第二筆收進去。
- **現在怎麼擋：** 已有程式擋。[#264](https://github.com/yaoshengmarketing-prog/cc18/pull/264) 修正已進 main 的資料，並在 `official-facts-policy` 拒絕「署名 + 同一人的括號別名／現用名（署名）」。[#265](https://github.com/yaoshengmarketing-prog/cc18/pull/265) 讓寫入端 `mergePerformerNames` 以官方署名為準，不再另收這類第二筆。本機 oldfix 的 `refresh-page-facts.mjs` 已外科同步。
- **還缺什麼：** 沒有。之後若再出現新的別名寫法，要把例子補進 `mergePerformerNames` 測試，不要只改單一作品檔。

### 24. 每小時發布不跑 postbuild 與百科測試，會紅的頁可以直接進 main

- **發生什麼：** 同上那幾部 HMN／HND／DASD 作品被推進 main 時，GitHub 的 `ci.yml` 通常沒有跟著跑（只看得到 Cloudflare Pages）。PR 一更新到最新 main，`movie-cards:postbuild` 才變紅。根本漏洞是發布路徑本身沒有這些檢查。
- **根本原因：** `scripts/publish/process-d1-one.mjs` 推 main 前有 build、registry／content 檢查與 search-index `--check`，但沒跑全部 postbuild（含 movie-cards）與目錄／百科測試。
- **現在怎麼擋：** 已有程式擋。[#265](https://github.com/yaoshengmarketing-prog/cc18/pull/265) 在推送前用 `process.execPath` 跑齊 postbuild 與 catalog-search、localization／encyclopedia 測試。檢查紅且還沒推出去就不推，該頁退回待修（不清稿、不下架，保留標題與正文漢字）。每小時發布是本機核准後派 GitHub Content pipeline，pipeline checkout main 再跑 publisher，所以合進 main 後下一次發布就生效。
- **還缺什麼：** main 上的 content publish 仍然通常不會建 `ci.yml` run；防線是發布前檢查，不是合併後的 GitHub CI。

### 25. 百科測試寫死公開作品數，新發布一出 CI 就紅

- **發生什麼：** `tests/performer-encyclopedia.test.mjs` 一度把美谷朱音（30368）的 `public_work_count` 寫死成 0，main 已有 HMN-746、HMN-634 後變紅；改成 2 之後，HMN-506 一發布又對不上。
- **根本原因：** 測試拿當下快照當永久數字。百科索引決策本來就應該在「0 部或多部」都維持 `INDEX_READY`，不該綁死作品數。
- **現在怎麼擋：** 已有程式擋。[#264](https://github.com/yaoshengmarketing-prog/cc18/pull/264) 改為查下限（30368 至少 2 部），高橋聖子（5509）目前仍查恰好 0 部；有已核實百科時，決策必須是 `INDEX_READY`。
- **還缺什麼：** 5509 若之後也有已發布頁，測試會再紅，那時應改成下限，不要再寫死新的確切數字。

### 26. 固定合併時段被 backfill :52–:09 與整點後的發布吃掉

- **發生什麼：** 2026-12-03 清晨，:50–:59 與 :00–:10 的合併窗口連續錯過。backfill 從每小時 :52 開跑，常常到下一個小時 :09 左右才放鎖；窗口裡又常有新的 content publish（例如 05:00 窗口的 HMN-506、05:50 窗口的 PRED-907、HMN-300）讓 PR 必須先更新、再等 CI，來不及在窗口內合。
- **根本原因：** 人工合併時段剛好疊在 backfill（:52 起，約 17 分鐘）與發布後的 Content pipeline 上。規則愈嚴，能合的空隙愈小。
- **現在怎麼擋：** 站主於 2026-12-03 08:47（台北時間 UTC+8）改規則：取消 :50–:10 時段限制。四把鎖全空、沒有進行中的 Content pipeline、PR 已是最新 main 且該 head CI 綠，任何時間都可以用 merge commit 合，一次一包（依序合，不是別張開著就不能合；見第 53 條與 `AGENTS.md`「合併方式」）。
- **還缺什麼：** 本機 `oldfix-merge` 自動閘門仍只在 :51 與 :01 檢查，排程時刻不擅自改，需站主決定要不要跟著調整。

### 27. 長時間等待合併的背景工作會被中斷，錯過本來可合的空檔

- **發生什麼：** 同一天為了等 :50–:10 窗口，背景工作要連續看鎖、pipeline 與 main 十幾到幾十分鐘。過程中任務被中斷後，#264 沒趕上當下已空的鎖，只好再等下一輪。
- **根本原因：** 把「等到條件符合再合」做成一場很長的背景等待；一被打斷，進度與時機都要重抓。
- **現在怎麼擋：** 人工規則。小步短回：每合完一包、或鎖被佔時最多等 15 分鐘就先回報卡在哪。不要把好幾個窗口的等待塞進同一場長工作。
- **還缺什麼：** 沒有程式能阻止工作被中斷。工單本身要寫明「短做短回」。

### 28. 合併閘門被 STOP 檔靜默暫停數小時

- **發生什麼：** 2026-12-03 03:36（台北時間 UTC+8）在本機 `C:\Users\User\cc18-ops\oldfix-merge\STOP` 寫入暫緩自動合併（當時是為了不要讓閘門先合到尚未處理審查意見的 #252）。之後 :51／:01 的閘門每次都立刻寫 `STOP_REASON` 就結束，不再檢查鎖、pipeline 或已綠的 oldfix PR。到 14:16 改名解除時，這份 STOP 已放了約 10.5 小時；期間 #266、#267 雖然已綠且可合，閘門也沒接手，只能人工合併。#255–#258 同樣一直等不到閘門。
- **根本原因：** STOP 沒有到期時間，閘門把它當成無限期暫停；每次早退的紀錄只有一小段 `STOP_REASON`，沒有「這份 STOP 已經放了幾小時」的醒目警示，容易讓人以為閘門只是沒輪到，而不是被暫停。
- **現在怎麼擋：** 已有程式擋。本機 `oldfix-merge\run-merge-gate.ps1`：STOP 可寫 `EXPIRES=yyyy-MM-ddTHH:mm:ss+08:00`（或 `有效至：`）。已到期就寫 `STOP_EXPIRED_ALERT` 並忽略這份 STOP，繼續檢查其他合併條件；未到期但檔案逾 6 小時，或沒寫到期時間且已逾 6 小時，就寫 `STOP_STALE_ALERT` 到當次 log，並追加 `oldfix-merge\logs\STOP-STALE.txt`，但仍然暫停合併。新建 STOP 應寫明原因與到期時間，處理完就改名（例如 `STOP.resolved-日期-原因`），不要只留一個沒有期限的 STOP。
- **還缺什麼：** 警示只寫在本機閘門 log 與 `STOP-STALE.txt`，沒有另推到聊天或站主通知。排程時刻本身不改。

### 29. 合併閘門解析 gh JSON 失敗，已綠的 oldfix PR 整晚不合

- **發生什麼：** 從 2026-12-02 16:51（台北時間 UTC+8）起，閘門只要走到「列出待合 PR」就寫 `ERROR parse pr list`，然後以 exit 3 結束。#251（當天 16:01）是排程最後一次成功自動合併；之後 #252、#255–#257 都是人工合的。#258（NEO-953）從 12/3 15:04 起 mergeStateStatus 已是 CLEAN、CI 全綠，整晚多次空檔（四把鎖都空、也沒有 Content pipeline 在跑）都沒合，到 12/4 09:20 仍是 OPEN。
- **根本原因：** 本機排程跑的是 Windows PowerShell 5.1，系統代碼頁是 CP950；`gh pr list --json` 輸出 UTF-8。舊腳本用 `2>&1 | Out-String` 再 `ConvertFrom-Json`，等於用 CP950 解讀 UTF-8。PR 標題裡的中文會把 JSON 字串的引號吃掉或插入非法跳脫，解析失敗。互動視窗有時是 UTF-8，手動跑會成功，所以不容易發現。12/3 14:16 加上的 STOP 到期檢查與此無關；腳本本身也須存成 UTF-8 含 BOM，否則 PowerShell 5.1 會用 CP950 讀腳本而語法錯誤。
- **現在怎麼擋：** 已有程式擋。本機 `oldfix-merge\run-merge-gate.ps1` 改為把 `gh` 的 stdout 重導到檔案，再用 UTF-8 讀出來解析（不再經過主控台代碼頁）；列表也不再抓用不到的 `title`。每次執行覆寫 `logs\heartbeat.txt`（時間、結果、當次 log 路徑）。若有 oldfix PR 已 CLEAN、可合併且 CI 綠超過 3 小時仍未合，追加寫入 `logs\STALE-PR.txt`。JSON 解析失敗寫 `logs\PARSE-ERROR.txt`；exit 非 0 寫 `logs\GATE-ERROR.txt`。
- **還缺什麼：** 警示只寫在本機檔案，沒有另推到聊天或站主通知。排程時刻本身不改。

### 30. OldFix 因別頁既有檢查紅 AUTO STOP 約 33 小時，且沒有警示

- **發生什麼：** 2026-12-03 00:19 與 01:19（台北時間 UTC+8）兩輪 OldFix，Codex 都已寫好 2 頁（IDPC-001、REBD-1063、START-658、FSFST-007），逐頁硬檢查與 qa-draft 都通過。但整批檢查 `official-facts:test` 紅在**另一頁 MIDA-771**（正文把 120 分鐘寫得像 FANZA 所列，資料卡配信版是 121 分鐘）。程式把整批還原，把寫好的頁丟進人工池，並以 exit 3 結束；連續失敗 2 次後 01:19 寫出 AUTO STOP。之後每小時 :13 的 OldFix 都只寫一行 `STOP_REASON: STOP file present` 就結束，直到 12/4 10:46 解除，停擺約 33 小時。MIDA-771 在 12/3 01:38 已修好進 main，但 STOP 沒人解。另外，對照組 30 頁裡有 12 頁在 OldFix 待補佇列，卻不在佇列的 `control` 跳過名單內。
- **根本原因：** 整批檢查不分「紅在本輪改的頁」和「紅在本輪沒改的頁」，一律整批還原、丟人工池、計入連續失敗。OldFix 也沒有像合併閘門那樣的「STOP 放太久」警示和每輪 heartbeat，所以停了一天多都沒被發現。佇列的 `control` 名單只有 18 頁，少了 12 頁對照組。
- **現在怎麼擋：** 已有程式擋（本機 `C:\Users\User\cc18-ops\oldfix\`，2026-12-04）。`oldfix-run.mjs`：整批檢查失敗時，先把本輪變更暫存到 `round-snapshots\<stamp>`，把 worktree 還原成該輪起點（origin/main）再跑一次同一個檢查當基準，判斷完再把本輪變更放回。基準也紅、且本輪紅字點名的頁都在基準點名的頁裡，就判定為「別頁紅」：不還原本輪寫好的頁、不丟人工池，佇列標 `kept_foreign_red`，以 exit 4 結束，並追加 `logs\FOREIGN-RED-ALERT.txt`；此時不 commit、不開 PR。其他情況照舊還原並丟人工池（exit 3）。`run-oldfix.ps1`：exit 4 不計連續失敗、不寫 AUTO STOP；STOP 可寫 `EXPIRES=`／`有效至：`，到期就忽略並繼續，未到期但逾 6 小時就寫 `STOP_STALE_ALERT` 到當次 log 並追加 `logs\STOP-STALE.txt`（同合併閘門）；每輪覆寫 `logs\heartbeat.txt`。佇列 `control` 補齊對照組 30 頁；另加 `rescue_hold` 名單（10 頁舊稿救援中，暫不排入）；`--ids` 手動指定也不能繞過對照組、不碰與 `rescue_hold` 名單。本機模擬：基準綠、紅在本輪改的頁 → own；基準紅在 MIDA-771、本輪只改 START-658 → foreign，且本輪變更完整放回。
- **還缺什麼：** 別頁紅時保留的頁不會自動開 PR，要等別頁修好後由人工從 worktree 或 `round-snapshots` 取回。`kept_foreign_red` 的頁不會自動回到待補。警示只寫在本機檔案，沒有另推到聊天或站主通知。排程時刻（:13）與每日上限本身不改。

### 31. FANZA 候選缺廠商前綴，寫稿前刷新查不到商品

- **發生什麼：** 2026-12-04，第 4 包（本 PR 分支 `codex/pkg4-fanza-prefix-20261204`）核對發現，REBD-1069、INSTV-742、ORECS-748 等新頁寫稿前刷新記成 `fanza_miss`，實際商品編號分別是 `h_346rebd01069`、`h_1472instv00742`、`h_1732orecs00748`。
- **根本原因：** 寫稿前刷新與 canary 各自維護一份 CID 候選清單，兩份都只有八個通用前綴，漏了 `h_346`、`h_1472`、`h_1732` 等廠商前綴。
- **現在怎麼擋：** 兩支程式共用 `fanza-cid-candidates.mjs`，先試 repo 資料中該 label 出現的額外廠商前綴，再依原順序試通用前綴。每個前綴都保留號碼原樣與補到五位的寫法，查到匹配商品即停止。只查該 label 的額外前綴，目前每部最多增加四次請求。TKG-003、TKG-004 與 GIGA 舊作撞號，共用模組會略過這兩筆錯配的 CID，API 即使回傳也會擋下。CI 透過 `official-facts:test` 驗證候選與撞號保護。
- **還缺什麼：** 新廠商前綴需要有可核對的 CID 才能加入對照表。現有作品比對沒有年份比對，跨語言標題也可能無法判定，其他撞號仍需用來源核對。
- **補充（2026-12-04 PR #275）：** 改了 `data/official-facts` 之後，`data/work-lastmod.json` 會過期，CI 的 lastmod:test 變紅（PR #275 第一次 CI 紅在 REBD-1069、INSTV-742、ORECS-748、STCV-610、STCVS-059 五頁）。資料 commit 之後要再跑  `npm run lastmod:refresh` 並一起 commit。補了官方發售日的作品，`data/search-index-v1.json` 的 `date_source` 也會從 `source_record` 變成 `official_release`，要跑 `npm run search-index:build` 一起更新（PR #275 第二次 CI 紅在這裡）。

### 32. PowerShell 5.1 用管線把中文工單餵給 Codex，工單變「?」，Codex 直接 SKIP

- **發生什麼：** 2026-12-04 13:28（台北時間 UTC+8）第 3 包第 1 批，用 PowerShell 腳本 `Get-Content -Raw -Encoding UTF8 prompt.txt | codex exec ... -` 派 3 頁（NHDTC-253、ROYD-361、FJIN-170）。三頁 Codex 都回 `SKIP …：訊息大量文字變成「?」`，沒改任何檔。
- **根本原因：** Windows PowerShell 5.1 把字串送進外部程式的 stdin 時，用的是 `$OutputEncoding`（預設 ASCII／系統字碼頁），不是 UTF-8，中文在送出前就被換成 `?`。
- **現在怎麼擋：** 人工規則：派 Codex 一律用 cmd 的檔案重導 `codex exec ... - < prompt.txt`（位元組原樣傳入），或由 Node `child.stdin.write(prompt)`（OldFix 的 oldfix-run.mjs 就是這樣）。本批改用 cmd 重導後 12 頁都正常寫完。派工後先看 Codex 回覆是不是 SKIP 與亂碼，再決定要不要重派。
- **還缺什麼：** 沒有程式檢查 stdin 編碼；之後若做共用派工腳本，應固定用 Node 或 cmd 重導，並在 log 記下派工方式。

### 33. 寫稿前刷新程式會改寫既有 official-listings 附檔，可能蓋掉先前核對紀錄

- **發生什麼：** 2026-12-04 約 13:25（台北時間 UTC+8）第 3 包第 1 批，為了產生寫稿用的核對摘要，在獨立 worktree 對 12 頁跑 `C:\Users\User\cc18-ops\oldfix\refresh-page-facts.mjs`。它改了 10 個 `data/official-facts` 檔，改寫 5 個既有 `data/official-listings` 檔，並新增 7 個 listings 檔。其中 ABF-395 的 listings 原本記著 12/3 用日本 IP 開啟 MGS動画 商品頁核對的配信開始日、收錄時間與評分 4.8（15 件），被換成刷新程式自己的範本內容，MGS 那段紀錄整段消失。本批已把這些資料檔全部還原，沒有進 PR。
- **根本原因：** 刷新程式寫 listings 時整份重寫，不是在既有內容上追加；「本次沒讀到」的舊核對紀錄不會保留。
- **現在怎麼擋：** 人工規則：手動跑 refresh-page-facts 產生摘要時，`--root` 指到自己的暫存資料夾，跑完用 `git status` 看 data/official-facts、data/official-listings 有沒有變；有變就先比對差異，確認沒有丟掉舊紀錄才決定要不要保留，否則 `git checkout --` 還原。本批正文只用 brief 與倉庫裡原本的 official-facts。
- **還缺什麼：** 刷新程式沒有「追加不覆寫」的保護，也沒有在覆寫前比對舊 listings 內容的檢查。修改刷新程式會碰到排程共用的程式，本 PR 不改，只列為建議。

### 34. 寫稿提示詞允許「來源檔日期可理解為配信開始日」，和 web-sources 的規則相反

- **發生什麼：** PR #270（2026-12-04 11:31 台北時間 UTC+8 合併）救回的 10 頁舊稿中，MUDR-397、MVSD-706、TIKB-226、HHF-111 四頁在「作品資料與出處」寫了「來源檔日期與官方配信開始日同一天，因此來源檔日期可理解為配信開始日」。Codex 審稿指出這是只因日期數值相同就推定來源檔日期的類型。合併後另開本修正 PR，把這四句改成「來源檔日期的類型尚未核實，不能據此改稱為配信開始日」，並為各官方日期標出來源（FANZA 商品頁／片商官方作品頁）。同批 FSFST-007 正文新增「標籤／レーベル：FALENO star（依 FANZA 公開前端資料）」，但 `data/review-quality/FSFST-007.json` 沒有對應的 evidence；本次以 FANZA 公開前端 GraphQL（2026-12-04 讀取，`label.name`＝「FALENO star」）補上來源網址、查證日期、欄位與值。
- **根本原因：** 寫稿提示詞 `scripts/editorial/local-codex-run.mjs`（commit bdad9c2e，2026-12-02 16:31）正文第 2 項寫「若配信開始日與來源檔日期同一天，可說明來源檔日期可理解為配信開始日」，與 `seo/knowledge/web-sources.md`「來源檔日期是哪一種日期仍未核實，不可據此改稱配信日」互相矛盾。寫手照提示詞寫，逐頁硬檢查與 qa-draft 也沒有攔這句。另外，補強舊頁時新增的外部事實只寫進正文，沒有同步補 review-quality 的 evidence。
- **現在怎麼擋：** 寫稿提示詞 `scripts/editorial/local-codex-run.mjs` 正文第 2 項已改成：來源檔日期即使與官方配信開始日同一天，也不能改稱為配信開始日；兩個日期要各自保留，並寫明「來源檔日期類型尚未核實」。程式檢查 `findSourceDateTypeInferences`（`scripts/editorial/lib/source-date-type-inference.mjs`）會在正文出現「來源檔日期」，又在附近把來源檔日期寫成「可理解為／視為配信開始日」或「可理解為與配信開始日相符」時變紅；「不能視為配信開始日」、以及只說「可理解為與配信開始日同日」的寫法不攔。此檢查已接進 `scripts/validate-content.mjs`（`SOURCE_DATE_TYPE_INFERENCE`）與 `npm run official-facts:test` 的 `tests/source-date-type-inference.test.mjs`。人工規則仍在：正文新增外部事實時，要在 `data/review-quality/<ID>.json` 的 evidence 補一筆：`source_url`、`checked_at`（UTC+8）、欄位與值。
- **還缺什麼：** 還沒有自動檢查新增外部事實是否有 evidence。本機 OldFix 的 `oldfix-run.mjs` 本身沒有這句提示詞（它呼叫倉庫裡的 `local-codex-run.mjs`），所以沒改那個檔。

### 35. 百科測試仍把高橋聖子的公開作品數寫死為 0，發布前檢查擋掉 6 部她的作品

- **發生什麼：** 2026-12-03 深夜到 12-04 清晨（台北時間 UTC+8），Content pipeline 有 8 次發布失敗。其中 6 次（12-04 02:53 MIDV-099、03:01 MIDV-010、03:54 MIDE-850、04:01 MIDE-709、04:07 SSNI-356、05:53 MIDE-489）都卡在發布前檢查的 `tests/performer-encyclopedia.test.mjs` 第 31 個測試「encyclopedia index path leaves ordinary performer decisions intact」：`assert.equal(person.public_work_count, 0)`（高橋聖子 5509）得到 `1 !== 0`。這 6 部都是高橋聖子的作品，發布時她的公開作品數從 0 變 1，測試就紅，程式不推 main，並把該頁退回 draft 待修、存進 `refs/notes/cc18-checkpoints/<id>`。另外 2 次（04:45 MKMP-768、06:02 PRED-888）是已推上 main 之後，等待 Cloudflare 部署的檢查逾時（`page_http_404`），兩頁其實已在 main，正式站也回 200。
- **根本原因：** 坑 25 修美谷朱音（30368）時，只把 30368 改成查下限，卻替 5509 留了一行「目前仍無已發布頁，查恰好 0 部」。發布前檢查是拿「main＋正在發布的那一部」來跑測試，所以只要佇列裡輪到高橋聖子的作品，這行必紅。不是產生作品或女優目錄的程式有 bug：模擬把這 6 部各自設為已發布後，5509 的 `public_work_count` 都是 1，且等於她的公開作品清單長度。
- **現在怎麼擋：** 已有程式擋。本 PR 刪掉 5509 寫死 0 的那行，改成只查下限；並對每一份已核實百科檢查：仍走百科索引決策（`INDEX_READY`／`HAS_VERIFIED_ENCYCLOPEDIA`），且 `public_work_count` 等於 `public_works.length`（數字和清單對不上才是程式 bug）。新增 `tests/encyclopedia-work-count-guard.test.mjs`，掃描百科測試原始碼，只要出現用 `equal`／`strictEqual`／`deepEqual` 把 `public_work_count` 或 `on_site_codes.length` 比對成確切數字就失敗；這個 guard 已加進 `npm run localization:test`（GitHub CI）與 `scripts/publish/process-d1-one.mjs` 的發布前檢查。
- **還缺什麼：** guard 只看百科測試檔，其他測試檔若寫死作品數不會被它抓到。失敗後存下的 checkpoint 會保留「退回 draft」的狀態，補跑時靠 D1 已完成的 editorial 重新核可（`rehydrate-completed`）；補跑仍須照原本流程逐部派 Content pipeline（stage=end-to-end），且要等本修正合併後。

### 36. 女優中文名查核不能只採信雙 AI，搜尋別名也不能升格成顯示名（2026-12-04）

- **發生什麼：** 第 5 包查 30 位女優中文名時，Gemini 第一次因提示詞附了露骨的作品標題而拒答，改成只列日文藝名後才回答。GPT 與 Gemini 對同一批人物仍有出入，例如 Gemini 漏掉 JKFace 的「釋愛麗絲」，以及台灣達人秀／JUKSY 的「雛形美久琉」。另發現白石るな 在 FANZA 有兩個不同女優 ID：IPZZ-944＝1112139、BACJ-190＝1113740，本站卻是同一個人物 ID。
- **根本原因：** AI 的回答可能因提示詞內容而拒答，也可能漏找來源；雙 AI 一致或不一致都不能取代來源頁查核。同名不保證同一人，且 display_name_zh_tw 會直接變成女優頁 H1。
- **現在怎麼擋：** 查名提示只列日文藝名，雙 AI 答案只當線索；每個中文名都要自己打開來源頁，確認頁面同時出現中文名與日文名，再記錄來源網址。同名不同人的白石るな 不套用中文名。H1 凍結，第 5 包只補 VERIFIED_TW_MARKET_NAME 別名，不改 display_name_zh_tw；既有 localization 測試限制顯示名核准名單，另以修改前後全部女優的 primary_display_name 比對確認不變。
- **還缺什麼：** 本站白石るな 的人物關係仍須另案釐清，未釐清前維持原樣。來源查核仍需人工逐頁確認，不能把兩個 AI 的答案直接當成已驗證資料。

### 37. 新增已驗證別名後，Person Schema 固定白名單未同步（2026-12-04）

- **發生什麼：** 第 5 包補上 14 個 VERIFIED_TW_MARKET_NAME 別名後，localization 測試中的兩項 catalog 檢查失敗，實際 Person Schema alternateName 比預期多出這 14 個名稱。
- **根本原因：** 現有規則會把有來源的已驗證台灣市場別名投影為 Schema alternateName，但 scripts/postbuild-seo.mjs 的 APPROVED_SCHEMA_ALTERNATE_NAMES 是固定名單，新增資料不會自動更新它。
- **現在怎麼擋：** 只把本包核准的 14 個名稱加入白名單，保留精確集合比對及禁止名稱檢查；重跑 localization:test 與完整 validate，確認別名投影和建置結果一致，並另比對全部人物 primary_display_name 不變。
- **還缺什麼：** 名單仍須隨核准別名手動同步；後續補名時應一併檢查 Schema 白名單，不能為了讓測試通過而改成接受任意別名。

### 38. 百科樣板假設每份資料都完整，新資料缺欄位就露出空白或 undefined；已發布正文殘留內部用語

- **發生什麼：** 2026-12-04 第 6 包製作 5 位女優百科頁（糸井瑠花、彩月七緒、幸村泉希、根尾朱里、一色沙羅）時，百科元件假設每份百科都有頭像、假名、羅馬字、類型統計和「不列筆數」，標題固定寫「三部入門推薦」。另外，SEO postbuild 對百科頁一律不把別名算進全站已核准別名聯集，原本的一色沙羅頁改成百科頁後，已核准的「一色さら」從聯集消失。新資料缺這些欄位時，頁面會出現「·  ·」空分隔、「主要類型：。VR：0%」、「另有 undefined 筆」；postbuild-seo 則報 `Person alternateName union mismatch`。一色沙羅在本站只有 2 部單體作，第三部推薦只能選共演作 MBMH-097，被「推薦必須是 lead」的檢查擋住。幸村泉希的 SNOS-358 只有本站來源檔列她，S1 與 FANZA 官方女優欄只列三田真鈴，卻被算成她的單體主演。另有 5 份百科的路線統計說明複製了只屬於幸村的 SNOS-358 句子，年表放了以查核日 2026-12-04 當日期的名字說明。CEAD-276、PPPE-447 正文仍有內部用語「依題供」，CEAD-276 另有「題供材料」；發布時的 `selection-gate`／`qa-draft` 只檢查新稿，已發布頁沒有回頭掃描。
- **根本原因：** 百科樣板是照既有 10 份資料完整的百科寫的，沒有處理缺欄位的情況。目錄規則沒寫明只有本站作品官方資料時的收錄口徑，也沒寫明官方女優欄沒列本人的作品不能算單體。內部用語清單只在寫稿及審稿階段檢查。
- **現在怎麼擋：** 頭像改為可省略；有頭像時仍檢查 src、alt、credit、寬高。名字列只串有值的部分；類型與 VR 都沒有時不顯示那一行；沒有「不列筆數」時不顯示「另有 N 筆」。百科頁的別名仍由該頁自己核對，但其中已在核准清單內的別名會算進全站聯集。推薦標題依推薦數顯示「兩部／三部入門推薦」；推薦仍必須是 lead 作品，一色沙羅改列 2 部單體推薦。SNOS-358 保留在幸村目錄並標署名來源，改列共演、不計入單體主演，目錄說明寫明原因。新百科的 `filmography` 只列本站已發布、且本站來源列她為演員的作品，`listed_total` 與 `filmography` 筆數一致，`filmography_note` 寫明口徑。兩頁的「依題供」改成「本站來源檔提供的…」，CEAD-276 的「題供材料」改成「本站來源檔提供的材料」，審核雜湊同步更新。
- **還缺什麼：** 已發布頁尚無內部用語自動檢查，MIDA-856、OREMO-642、PBD-530、PPPE-292 仍有「題供」待處理。糸井瑠花、彩月七緒沒有合適的官方臉部照，暫不放頭像。百科測試不可寫死作品數（見第 35 條）。本機主 repo 的 node_modules 裝的是 TypeScript 7.0.2，lockfile 指定 6.0.3，用它接到 worktree 會讓 `taxonomy:test` 因 `ts.ModuleKind` 不存在而失敗；本包改接 pkg5 worktree 內與 lockfile 一致的 node_modules。改了已發布正文（CEAD-276、PPPE-447）後，`lastmod:test` 會要求 `data/work-lastmod.json` 對上該正文最後一次 commit 的時間；先 commit 正文，再 `npm run lastmod:refresh`，再另開一個只改 lastmod 的 commit。若用 `commit --amend` 把 lastmod 併回正文 commit，commit 時間又變，lastmod 會再次過期。本條（38）與 #275（31）、#276（32、33）、#279（34）、#280（35）、#284（36、37）都在同一位置新增條目，依序合併時會衝突，解衝突時保留全部條目並照號碼排序。PPPE-447 正文與 #279 改的是不同段落，可乾淨合併；但兩邊都改了 `data/review-quality/PPPE-447.json` 的 `review_sha256`，合併後要依合併後的正文重算。

### 39. main 上有一頁測試紅，OldFix 連續 11 輪寫好的頁（15 頁）全部出不了貨，且無人知道
- **發生什麼：** 2026-12-05 04:30（台北時間 UTC+8）補跑的 MIDE-709 上線，正文把「DVD 與 Blu-ray 各 150 分鐘，FANZA 配信版 146 分鐘」寫在同一句；`tests/body-runtime-alignment.test.mjs` 以句號切句、同一句有 FANZA 字樣就拿所有未標版本的分鐘數對配信版，判成不符，`official-facts:test` 在 main 上變紅（13:00 後 MIDV-231 同樣中招）。從 05:13 起每一輪 OldFix 都照常寫好 1～2 頁，整批檢查被判「別頁紅」（kept_foreign_red，exit 4）而不開 PR；到 14:00 共 15 頁寫好卻停在舊 worktree，而且 exit 4 只寫一行檔案紀錄，沒有警示。站主看到的是「Codex 額度用得很少」。
- **根本原因：** 一、上線前沒有擋下「同一句混寫 DVD 與 FANZA 分鐘」的句子（補跑與新稿的 pipeline 沒有把這條測試當成發布前條件）。二、`kept_foreign_red` 的頁沒有任何程式會在 main 修好後把它們撿回來（踩坑 30 的「還缺什麼」第一項），exit 4 也沒有明顯警報。
- **現在怎麼擋：** 已修 MIDE-709、MIDV-231（PR #293，拆成兩句，字數不變）。本機 `C:\Users\User\cc18-ops\oldfix\`（2026-12-05）：新增 `recover-kept.mjs`，`run-oldfix.ps1` 每輪開頭若佇列有 `kept_foreign_red`，就把那些頁搬到新的 `oldfix/` 分支、重跑整批檢查、開 PR（只搬各頁自己的 5 個檔；main 上該檔已被改過、字數減少、或檔頭凍結欄位有變就不搬、該頁改回 pending）；檢查仍紅就寫 `C:\Users\User\cc18-ops\ALERTS\ALERT-OLDFIX-MAIN-RED.txt` 並暫停寫新頁；exit 4 寫 `ALERT-OLDFIX-FOREIGN-RED.txt`，其他非 0 非 3 寫 `ALERT-OLDFIX-ERROR.txt`，下一個 exit 0 清掉。12/5 已用它救回 15 頁（PR #294）。
- **還缺什麼：** `ALERTS` 資料夾還沒有推到聊天或站主通知，要有人看。pipeline 發布前還沒有把 `official-facts:test` 放進必過條件，同類句子仍可能再上線。

### 40. 磁碟滿了，整點發布與 OldFix 同時失敗，而且錯誤訊息看起來像別的問題
- **發生什麼：** 2026-12-05 14:00 前後 MSI 的 C 槽剩 0 位元組（`cc18-ops\worktrees` 累積約 80 個舊 worktree、約 29 GB，每個約 360 MB）。14:13 OldFix 的 Codex 寫檔失敗（`磁碟的空間不足`），14:40 整點發布在 `git worktree add` 就失敗（`No space left on device`、END exit=1），OldFix 15:13 因「上一輪發布沒有 END exit=0」讓路。
- **根本原因：** 做完的任務 worktree 沒人清；OldFix、發布、閘門都不檢查剩餘磁碟，磁碟滿的症狀分散在 Codex log、git 錯誤和 exit code 裡。
- **現在怎麼擋：** 2026-12-05 已清掉乾淨且分支已合併的 worktree（約 29 GB，髒的、未合併的都保留）。`run-oldfix.ps1` 開輪前檢查 C 槽剩餘，少於 5 GB 就不開輪並寫 `ALERTS\ALERT-DISK-LOW.txt`；`sync-oldfix-prs.ps1` 少於 3 GB 不同步。
- **還缺什麼：** 整點發布（hourly）與 backfill 腳本本身還沒有磁碟檢查；沒有自動清理舊 worktree 的排程，要定期（建議每週）人工清。

### 41. 合併閘門只排在 :51 與 :01，剛好撞上整點發布與 backfill，11 小時一個空窗都沒有；且舊分支的綠燈沒對現在的 main
- **發生什麼：** 2026-12-05 03:00 到 14:50，閘門 24 次執行全部因「Content pipeline 進行中」「editorial 鎖」或「backfill 鎖」讓路，oldfix PR #282、#283、#291、#292 一直沒合；#282、#283 還因 `data/work-lastmod.json` 衝突變成 DIRTY，閘門只會跳過。另外 12/5 00:01 合進去的 #281 是對舊 main 跑的 CI，沒過新加的 SOURCE_DATE_TYPE_INFERENCE 檢查，把壞句子帶進 main（踩坑 34）。
- **根本原因：** 閘門時間窗（:51–:10）與整點發布（:40 起，常跑到 :50 之後）、backfill（:52 起）重疊；OldFix 自己的 :13–:30 才是常態空窗，閘門卻不在那裡跑。閘門只看 PR 當時的 mergeable 與 CI，不管 PR 起點之後 main 有沒有改程式或測試；衝突的 PR 沒人處理；沒有「閘門太久沒走到合併步驟」的警報。
- **現在怎麼擋：** 本機 `C:\Users\User\cc18-ops\oldfix-merge\`（2026-12-05；排程時刻沒改）：`run-oldfix.ps1` 每輪結束放掉本輪鎖之後立刻呼叫 `run-merge-gate.ps1 -AfterOldfix`（略過時間窗，其他條件照舊）；閘門開頭先跑 `sync-oldfix-prs.ps1`：PR 衝突（只含 work-lastmod、search-index 時自動取 main 版再重算），或 main 自 PR 起點後改了 content／data／public／docs 以外的檔，就用 `sync-pr-branch.mjs` 把 main 併進 PR 分支並 push，讓 CI 用現在的 main 重跑，CI 綠才合；超過 4 小時沒走到「鎖與 pipeline 都空」且有開著的 oldfix PR，寫 `ALERTS\ALERT-GATE-STARVED.txt`；同步失敗寫 `ALERTS\ALERT-PR-SYNC-FAILED.txt`。
- **還缺什麼：** 閘門與 OldFix 都沒檢查「main 本身是紅的」就合併（紅燈由 OldFix 的 recover 流程與 ALERT 發現）；一次只合一個、每個合完同步下一個，PR 多時要幾輪才清完；`ALERTS` 沒有推到站主。

### 42. 寫稿前刷新把兩位演員連成一個「名字」，整批檢查全綠，建置後檢查才紅
- **發生什麼：** 2026-12-05 救援 PR #294 的 CI 在 `movie-cards:postbuild` 紅：`Visible performer links disagree with typed relations for cc18:SDAB-358`。SDAB-358 的 `data/official-facts` 被刷新寫進 `performers_ja` 一筆「要 結愛 相沢 澪」（兩位演員連在一起），頁面因此多出一個對不上演員頁的連結。
- **根本原因：** `mergePerformerNames` 只去掉重複與別名，不會擋「等於其他幾筆串起來」的項目；OldFix 本機整批檢查不跑 build 與 postbuild，所以本機全綠、到 CI 才發現。
- **現在怎麼擋：** 已移除該筆（PR #294）。`mergePerformerNames` 新增 `dropConcatenatedPerformerNames`，並新增 `tests/official-facts-performer-concat.test.mjs`（掃全部 official-facts），接進 `official-facts:test`。
- **還缺什麼：** OldFix 與救援流程的本機檢查仍不含 build／postbuild，這類頁面連結問題只能靠 CI 抓；合併閘門要求 CI 綠才合，所以不會上線，但會讓 PR 卡住。

2027-01-01 補記（DLDSS-590）

- **發生什麼** Content pipeline 三次使用含相同合併署名的檢查點，演員連結數超過上限，建置後驗證失敗。
- **根本原因** 官方把兩位演員以斜線合併署名，同時分別列出兩人。原清理規則只處理空白，作品頁的姓名比對把合併署名也連到第一位演員。
- **現在怎麼擋** `dropConcatenatedPerformerNames` 識別半形和全形斜線，只有每段都已獨立列出才移除整筆。發布前檢查清理本次作品的既有或新取得資料，涵蓋還原的檢查點。`tests/official-facts-performer-concat.test.mjs` 覆蓋兩種斜線、空白及需保留的斜線藝名。
- **還缺什麼** 合併後確認正常排程能通過 DLDSS-590 的發布驗證。

### 43. 整點發布把「同一句混寫 DVD 與 FANZA 片長」的新頁直接推進 main，OldFix 又被別頁紅燈卡住
- **發生什麼：** 2026-12-05 16:07（台北時間 UTC+8）整點發布把 MIKR-055 推上 main（正文同一句寫「DVD、Blu-ray 版各 170 分鐘，FANZA 記錄配信版 173 分鐘」）；17:09 又發布 JUY-845（「DVD 版片長為 120 分鐘；FANZA…117 分鐘」）。`tests/body-runtime-alignment.test.mjs` 以句號切句，同一句有 FANZA／商品頁字樣就把未標版本的分鐘數拿去對配信版，兩頁都紅。16:13 起 OldFix 連續數輪 exit 4（FOREIGN_RED），寫好的頁（含 NSFS-514）開不出 PR；#282、#283 同步到這份 main 後 CI 也跟著紅，閘門一直跳過。這是踩坑 39（MIDE-709／MIDV-231）同一條規則，換成新發布的頁。同一時段發布的 NHDTC-256，「呈現方式」又被切在 40 字（「尚無官方章節表可」），讓 7B 包新加的程式檢查也紅。
- **根本原因：** 整點發布（`scripts/publish/process-d1-one.mjs`）直接推 `main`，當時已跑部分 postbuild 與女優／搜尋測試，但沒跑 `official-facts:test`（含 body-runtime-alignment、SOURCE_DATE_TYPE_INFERENCE）。GitHub CI 是發布之後才跑，擋不住已經進 main 的紅燈。寫稿端把兩個版本的片長寫在同一句（用逗號或分號隔開），檢查只認句號。
- **現在怎麼擋：** 已修 JUY-845、MIKR-055（把分號／逗號改成句號拆成兩句，正文漢字不變，title／H1 未動），並補完 NHDTC-256 的呈現方式句子。發布程式在 commit 前補跑 `official-facts:test` 全組以及「呈現方式」不得斷在 40 字倍數的檢查，不過就拒絕推 main；`tests/publisher.test.mjs` 鎖住這一步必須在 `git add` 之前。OldFix 碰到別頁紅燈時已寫 `C:\Users\User\cc18-ops\ALERTS\ALERT-OLDFIX-FOREIGN-RED.txt` 與 `ALERT-OLDFIX-MAIN-RED.txt`（見踩坑 39）。
- **還缺什麼：** 已在佇列、尚未發布的稿若有同樣寫法，要等發布前檢查擋下再改，不會進 main。`ALERTS` 仍沒有推到站主通知。
### 44. 「要日本 IP 才查得到」的清單裡，一半其實是程式少了 FANZA 前綴，台灣 IP 就查得到
- **發生什麼：** 2026-12-06 站主要求清查 `oldfix\needs-japan-ip.txt`。清單裡的 QBD-104、ECB-172、SMRA-005、TOTK-025、GNS-163（以及已刷新後才命中的 REBD-1082、REBD-930、MARN-006、DOKS-691）被標成「FANZA 對不到、需要日本 IP」，實際上 FANZA 公開 GraphQL 用台灣 IP 就查得到，只是 CID 前綴不在候選清單：QBD 用 `24`、ECB／SMRA 用 `2`、TOTK 用 `h_1133`、GNS 用 `h_1596`。同一輪還發現：日本 IP 瀏覽器上 FANZA 的關鍵字搜尋頁（`video.dmm.co.jp/av/list/?key=番號`）連已知存在的 GNS-163 都回「找不到」，搜尋頁不能拿來證明「FANZA 沒有這部」；HEYZO 官網 3964、3994 在日本 IP 也是 404，且 HEYZO 作品頁本來就沒有片長欄；MGS 對不存在的商品會轉回首頁，不是錯誤頁。
- **根本原因：** `fanza-cid-candidates.mjs` 的片商前綴表只收錄已見過的片商；新片商的前綴沒人補，刷新程式就把「對不到」直接歸成「需要日本 IP」，額度有限的日本 IP 因此被排在不必要的工作前面。清單也沒有自動把已補齊的番號移出。
- **現在怎麼擋：** PR #315 補上 qbd／ecb／smra／totk／gns 前綴，並在 `tests/fanza-cid-candidates.test.mjs` 鎖住（含 TKG-003／TKG-004 撞號保護）。新增 `scripts/editorial/scan-fanza-cid.mjs`：進日本 IP 之前先用台灣 IP 掃 1–2100 與 h_1–h_2100 的常見前綴，只有官方品番（makerContentId）與站內番號完全一致才算命中。第三方資料庫（av-analysis、shutsuen、av-tokutei 等）只當找 CID 的線索，一定要再用 FANZA GraphQL 對一次才能寫進 official-facts。FANZA genres 明列「女子校生」的作品（DOKS-691、QBD-104）依站主規則不寫入，列為待審。
- **還缺什麼：** 清單（`oldfix\needs-japan-ip.txt`）仍靠人工清；建議刷新程式在寫入 needs-japan-ip 之前自動呼叫掃描腳本一次。XMOM-51、MGNL-209、SCOH-270、SKEJ-100、OTIM-707 掃過 1–2100 前綴仍無命中，可能不在 FANZA 影片區；日本 IP 的 FANZA／MGS 搜尋也沒找到，需要找片商官網或其他正規販售頁。

### 45. 官方簡介用「J●」遮蔽 JK，Editorial 拒絕被算成錯誤率，補舊作品排程整段停住
- **發生什麼：** 2026-12-06 02:05（台北時間 UTC+8）補舊作品排程在收東條夏 HMN-752 時，Editorial 因官方簡介「マッチングアプリで出会った女の子はどう見てもJ●。」拒絕產稿。本輪 2 部中 1 部失敗（50% 超過 20% 門檻），寫了 `C:\Users\User\cc18-ops\backfill\STOP`，之後每小時 :52 只看到 STOP 就結束，排程從 02:05 一直停到站主指示複核。
- **根本原因：** 選片時的 `pending_minor` 只認「國中／小學／中學生／未滿 18」，沒認 JK、J●、J〇、女子校生、女子高生、高校生、高中。官方日文簡介的 J●（JK 的遮蔽寫法）要等到寫稿才被擋下，又被算進單輪錯誤率，整段排程停擺。站主規則本應跳過這類作品、只待審，不得刪除、下架或排除。
- **現在怎麼擋：** 2026-12-06 14:28（台北時間）已用台灣 IP 核對本中官網 https://honnaka.jp/works/detail/HMN752 與 FANZA https://video.dmm.co.jp/av/content/?id=hmn00752 ，原句相同，未用日本 IP。HMN-752 列入 `C:\Users\User\cc18-ops\backfill\skip-defer.json`（跳過／暫緩清單，不是排除名單），已從候選 picks 拿掉；D1 工作保留，站上該頁本來就未發布。STOP 已改名為 `STOP.resolved-20261206-hmn752-official-jk-deferred`。本機新增 `official-skip-check.mjs`（含 `--self-test`），選片與拿到官方資料後都要跑；命中則只待審並跳過、不計錯誤率、不寫 STOP。
- **還缺什麼：** 跳過檢查腳本本身仍在本機 ops（尚未搬進 repo）。repo 以 tests/ops-pitfalls.test.mjs 鎖定本條紀錄。CJOD-222 官方簡介的「少年」年齡不明，仍待站主判斷，未列入跳過清單。

### 46. 站內連結沒問題，但約 1000 個 noindex 頁分走連結；正文有指向不存在頁面的連結
- **發生什麼：** 2026-12-06（台北時間 UTC+8）盤點 Google 收錄偏低的原因。從首頁爬，850 部作品全部 2 次點擊內到得了，所以不是「找不到」。實際問題有三個：(1) 站內有 8 個壞連結（正文連到 /works/、/tags/compilation/、/tags/swimsuit/，這三個網址是 404）；(2) 全站約 1,031 個頁面是 noindex（系列 302、女優 288、番號前綴 209、標籤 115、片商 90、月份 24、搜尋 1），作品頁連出去的連結有 10.85% 是進這些頁；(3) 作品頁彼此連結比例只有 4.70%。
- **根本原因：** noindex 規則是「公開作品少於 3 部」「女優只有 1 部」「題材標籤規則」，這些是品質門檻而不是 bug，但站內連結不分可不可收錄一律連過去。正文是舊稿寫死的連結，連到後來沒有建出來的頁面。
- **現在怎麼擋：** 第 8 包新增 `scripts/seo/internal-link-audit.mjs` 與 `npm run internal-links:test`（已納入 validate）：站內不可有壞連結、網站地圖不可含 noindex／非 canonical／404／被排除作品、每部可收錄作品首頁起 ≤3 次點擊且至少 2 個可收錄來源頁連入（皆用資料算，不寫死作品數）。壞連結在 `scripts/postbuild-seo.mjs` 渲染後只拿掉連結、保留文字，不動 md。作品頁新增「接續閱讀」把連結導向作品頁。noindex 盤點在 `reports/seo/noindex-inventory.md`。
- **還缺什麼：** 本包不改任何 noindex 開關；是否放寬門檻由站主決定。另外 `CC18_VALIDATE_REUSE_DIST=1` 驗證時共用 node_modules 的 Vite 快取不可寫，已改用 worktree 內快取。

### 47. 中文片名藏在收合區、女優別名只開放 5 人，台灣人搜中文譯名時找不到我們
- **發生什麼：** 2026-12-06 查 Search Console，「片名」類搜尋近 90 天曝光為 0。作品頁的繁中片名（frontmatter sourceTitle）只放在 WorkFacts 最下面收合的 <details data-nosnippet> 裡，JSON-LD 也沒有；女優別名只有 PR #204 的 5 個試驗 ID 會顯示。
- **根本原因：** 把來源片名當成「內部資料」，沒有當成搜尋字詞；別名開放範圍用寫死的 5 人白名單控制，而不是用資料的查核狀態決定。
- **現在怎麼擋：** src/lib/work-display-titles.mjs 以程式決定哪些頁顯示「中文片名」並輸出 Article.alternateName（只用已存 sourceTitle，不翻譯；含學生字樣、沒有漢字、與 H1/title/seoTitle 相同、對照組 30 頁與保留頁都不顯示）。女優別名改由資料資格決定（已查核 type、searchable、與主名不同、去重），演員頁與作品頁的可見文字與 JSON-LD 由 scripts/postbuild-seo.mjs 檢查一致；測試見 tests/work-display-titles.test.mjs、tests/performer-localization.test.mjs、tests/performer-catalog.test.mjs。H1/title/seoTitle/socialTitle 與女優主顯示名沒有改。
- **還缺什麼：** 約 10 頁中文片名含學生字樣，只列入待審、不顯示（沒有下架）；約 13 個有別名的演員頁仍是薄頁 noindex，要等內容補厚才會被收錄。另外 worktree 共用主 repo 的 node_modules 連結時，Astro／TypeScript 版本可能與 package-lock 不符，build 要用鎖檔版本驗證，否則會誤判。成效要等 Google 重新收錄後，看 Search Console 的片名與女優別名搜尋曝光。

### 48. 資料到底齊不齊沒有程式量得出來；中文名來源混成一種；排程用的 refresh 程式是 repo 外的副本
- **發生什麼：** 2026-12-06 站主要求「資料收集完備」。第 10 包盤點 857 部公開作品、494 位女優才發現：官方標籤、FANZA 品番、作品類型的已完備筆數原本都是 0，女優經紀公司 0、日文藝名只有 5 人；中文片名 861 筆全是來源站標題（source_title），沒有一筆官方中文名，卻一直被當成「中文片名」看待。另外 repo 裡的 scripts/editorial/refresh-page-facts.mjs 會直接覆蓋既有 official-facts，而 OldFix 排程實際跑的是 C:\Users\User\cc18-ops\oldfix\refresh-page-facts.mjs 這份 repo 外的副本。
- **根本原因：** 過去只有「這頁能不能發布」的檢查，沒有「每個欄位有沒有值、有沒有來源」的量表；中文名沒有分「官方中文名／台灣市場名／本站翻譯／來源標題」；改 repo 的程式不等於改到排程。
- **現在怎麼擋：** 第 10 包新增 reports/data/data-completeness-standard.md（欄位標準、來源等級 A–D、D 級不上網站、禁收真實姓名／私人帳號／感情／健康）、scripts/data/data-completeness-audit.mjs（npm run data:audit，產出前後覆蓋率）、tests/data-completeness.test.mjs（接進 workflow:test：每筆新資料要有 source_url、verified_at、source_grade，D 級與禁收欄位會報錯，不寫死數量）。新補的資料放在 data/official-facts-extra、data/performer-profiles-extra、data/corrections，refresh 程式不會寫這些目錄；repo 版 refresh-page-facts 改成保留既有 official-facts。
- **還缺什麼：** 版本日期、片長、精選集收錄關係、無掛名作品歸戶仍有大量缺口，列在 reports/data/deep-research-queue.md 等 GPT／Gemini 深挖並核對官方後才能寫入。OldFix 排程副本會覆蓋 official-facts 的問題已在第 49 條處理。

### 49. OldFix 排程跑的是 repo 外的 refresh 副本，官方資料保護沒套到
- **發生什麼：** 2026-12-07 確認 \CC18-OldFix 寫稿前刷新呼叫的是 C:\Users\User\cc18-ops\oldfix\refresh-page-facts.mjs，不是本輪 worktree 的 scripts/editorial/refresh-page-facts.mjs。第 10 包（PR #327）已讓 repo 版改成不覆蓋既有 official-facts，但排程仍用舊副本，硬規則形同沒套到排程。
- **根本原因：** 排程與 repo 各維護一份程式，改了一邊，另一邊還是舊的。
- **現在怎麼擋：** oldfix-run.mjs 改為直接呼叫本輪 worktree 的 repo 版；cc18-ops\oldfix\refresh-page-facts.mjs 改成只轉呼叫的包裝檔（標記 CC18_OLDFIX_REFRESH_WRAPPER），內容必須與 repo 的 scripts/editorial/oldfix-refresh-page-facts-wrapper.mjs 一致。排程開跑前執行 scripts/editorial/lib/assert-refresh-facts-source.mjs：包裝檔若與 repo 不一致、或 repo 版少了 retain-official-facts 保護，就停下來寫 ALERTS\ALERT-OLDFIX-REFRESH-SOURCE.txt，不硬跑、不計連續失敗。tests/refresh-facts-retain.test.mjs 會實際跑 refresh-page-facts，確認既有 official-facts 位元組不變。
- **還缺什麼：** 這次保護只針對 official-facts（以及 extra／corrections 不被 refresh 寫入）；official-listings 仍會依既有行為被刷新寫入。舊的完整副本已備份為 refresh-page-facts.mjs.bak-20261207-before-wrapper。

### 50. Gemini 只有最低檔（4 Hydrogen）肯回答成人題；一次貼整批長清單，它會停止上網、全部回「找不到」
- **發生什麼：** 2026-12-07 第 12 包用 Gemini 當第二意見，只有 4 Hydrogen 這個最低檔會回答成人演員的問題。把一整批 15 位、每位 11 個欄位的長清單一次貼過去時，它不再上網查，整批都回「找不到」。
- **根本原因：** 低檔模型對長題目會省略搜尋；而且成人題在較高檔會被拒答，所以只能用最低檔，沒有別的選擇。
- **現在怎麼擋：** 發問規則是「一次只問 3 位、題目寫短」；答案貼回 data/performer-profiles-extra 時用 scripts/data/merge-second-opinion.mjs 與第一組答案逐欄比對（一致記 agreement_count、附第二個來源；不一致時官方或較高等級當主值，另一個放「又譯／另有說法」；GPT 沒有而 Gemini 有的直接補進去），單位測試見 tests/merge-second-opinion.test.mjs。Gemini 的來源大多是維基百科，等級依來源網址判斷，維基最高 C。答案裡被替換成 [suspicious link removed] 的帳號連結，由 handle 重組為 https://x.com/<handle>，不寫進資料。
- **還缺什麼：** Gemini 目前只有第 1 批 15 位有答案；第 2–4 批要改成每次 3 位的短題目再發問。維基百科（C 級）的值與 GPT 不一致時，仍只能放進又譯／另有說法，等官方來源出現才會升級。

### 51. 共用別的目錄的 node_modules，版本會和 package-lock 對不上，本機 build 看起來像壞掉
- **發生什麼：** 2026-12-07 第 13 包要在 worktree 做本機 build、檢查女優頁「公開演藝資料」時，把 node_modules 連結到另一份 checkout（Documents\Claude\Projects\cc18）。那份裝的是 Astro 7.4.4 和 TypeScript 7，但這個 repo 的 package-lock 鎖的是 Astro 7.2.6 和 TypeScript 6.0.3。結果先被 Node 22.15 擋下（Astro 7.4 要更新的 Node），改用 Node 26 之後，`astro check` 又報「does not currently support TypeScript 7.0」。其實程式沒壞，是安裝來源錯了。
- **根本原因：** package.json 裡 astro、typescript 寫的是 latest，別人若對共用目錄跑 npm install 就會升到最新版；worktree 再去借用那份 node_modules，就和自己的 lock 不一致。
- **現在怎麼擋：** 本機驗證必須用符合 lock 的安裝：在該 worktree 執行 npm ci，或只借用「已經用同一份 package-lock 做過 npm ci」的 node_modules。scripts/astro-build.mjs 開頭會跑 scripts/ops/assert-lockfile-install.mjs（npm run ops:assert-install），比對 top-level 套件版本；不符就停下來，並提示在此 worktree 執行 npm ci，不要借用其他專案或過期目錄的 node_modules。測試見 tests/ops-lockfile-install.test.mjs，已接入 data:test 與 workflow:test。
- **還缺什麼：** 沒有把 package.json 裡的 latest 改成鎖死版本，之後若有人在主目錄跑 npm install，仍可能再把那份安裝升上去；只要不把那樣的 node_modules 借來用，驗證腳本會擋下。

### 52. 無掛名題單仍要求「官方署名證據」，GPT 整批只好答「找不到」

- **發生什麼：** 2026-12-07 站主已定新規則：官方優先；官方沒有就用非官方網站，一家來源即可、不必證實真假、多數決、另有說法。但第 05–07 批（45 題無掛名歸戶）題單開頭仍要求「必須附官方署名證據」，每題也問「是否有獨立官方署名證據」。GPT 依題單作答，45 題全寫「找不到」，其實公開網站可能已有女優歸屬。
- **根本原因：** 題單產生腳本（`scripts/data/data-completeness-audit.mjs` 的深挖清單）和批次開頭，還停在舊的「只接受官方署名」口徑，和當天已寫進完備標準的新規則不一致。匯入器也還規定未掛名歸屬要兩家或 A／B 才能當主值。
- **現在怎麼擋：** 共用開頭與用詞改放在 `scripts/data/research-prompt-rules.mjs`；題單、queue 與 `scripts/data/render-research-batches.mjs` 都用同一套規則，答案表加「另有說法」欄。檢查（tests/research-prompt-rules.test.mjs，已接入 data:test）會在題單文字出現「必須官方」「官方署名證據」等衝突寫法時報錯。匯入器可讀「題號｜番號｜女優日文名｜女優中文名｜來源網址｜一致家數｜另有說法」；一家來源也可當主值，標「網路公開資料整理」並記來源家數，多家衝突時多數決。資料收集規矩見 `docs/ops/data-collection-rules.md`。
- **還缺什麼：** 第 05–07 批已另外追問重答，本包不匯入舊的全「找不到」答案；重答回來後再匯入。批次 08–19 若尚未重問，應改用新題單再發。


### 53. 「一次一張 PR」被誤解成別張開著就不能合

- **發生什麼：** 2026-12-07 合 [#338](https://github.com/yaoshengmarketing-prog/cc18/pull/338)（batch-05–11 未掛名作品女優歸屬匯入）時，[#332](https://github.com/yaoshengmarketing-prog/cc18/pull/332)（舊頁補強排程：FNS-272、MXGS-1452）仍開著。執行端把「一次一張 PR」理解成「只要另有已開 PR 就不能合」，因此在四把鎖已空、Content pipeline 未在跑或排隊、#338 CI 已綠時沒有合併，延誤上線確認。
- **根本原因：** `AGENTS.md` 與本檔只寫「一次一包」，沒有寫清這是「一張一張依序合、不要同時合多張」，也沒有寫清排程自己的 PR（如 `oldfix/`）由排程合併流程處理，人工不要去動，也不必等它關上。
- **現在怎麼擋：** `AGENTS.md`「合併方式」與本檔站主底線、第 10 條已改寫這個意思。舊頁排程 PR 交給 `oldfix-merge`，不要代為合併。本項由 `tests/ops-pitfalls.test.mjs` 檢查關鍵用語仍在。
- **還缺什麼：** 沒有在合併腳本裡自動阻止「同時合兩張」或「誤手動合排程 PR」。人工仍要自己不要並行執行 `gh pr merge`，也不要去動 `oldfix/` 等排程 PR。

### 54. 發布檢查把經紀公司資料來源當成付費連結，4 篇排程全數沒上線

- **發生什麼：** 2026-12-07 07:21（台北）[排程](https://github.com/yaoshengmarketing-prog/cc18/actions/runs/47715700237/job/146291310625)跑 4 篇，沒有一篇上線。發布前的 `scripts/validate-performer-encyclopedia-postbuild.mjs` 回報 `/actresses/cc18-tv-actor-189/: external link without sponsored: https://www.t-powers.co.jp/talent/…`（經紀公司藝人頁，是「公開演藝資料」區塊的資料來源），發布以 PUBLISH_VALIDATION_FAILED 中止。同一次排程另有獨立問題：生圖服務 aitokenking 回 402「Insufficient credit」（餘額約 0.007，單張 0.04），這個與連結檢查互不相干，光加值也過不了連結檢查。
- **根本原因：** 這個檢查原本假設女優頁與作品目錄頁上的外部連結都是「導流推廣」連結，一律要求 `rel="sponsored"`。後來新增的「公開演藝資料」「作品公開資料」等區塊，連的是經紀公司、片商、官方、媒體等資料來源，不是付費連結，卻也被要求 sponsored。另外 CI 沒有跑 `encyclopedia:postbuild`，這類問題只有在發布當下才會爆，PR 綠燈抓不到。
- **現在怎麼擋：** 判斷改放在 `src/lib/outbound-link-policy.mjs`：只有付費／推廣連結才必須 sponsored，判斷依據是網域清單（cc18.tv 推廣目的站、DMM 聯盟轉址、A8、AccessTrade、ValueCommerce 等）、網址上的聯盟參數（af_id、a8mat 等），或標籤 `data-link-role="affiliate|promo|paid"`。經紀公司、片商、官方、媒體等資料來源連結不必 sponsored。連結掛上 `data-link-role="source"` 也不能讓付費網域或帶聯盟參數的連結免檢。檢查不是關掉，是分類。測試 `tests/outbound-link-policy.test.mjs`（`npm run outbound-links:test`，已接入 validate 與 CI）涵蓋：誤判的經紀公司連結要過、真正付費但沒 sponsored 的要擋、改標成 source 也要擋。CI 也新增 `npm run encyclopedia:postbuild` 步驟。
- **還缺什麼：** 付費網域清單是人工維護；新增聯盟或推廣夥伴時，要把網域加進 `outbound-link-policy.mjs`，或在連結上標 `data-link-role="affiliate"`。生圖餘額不足不在這個修法範圍，站主決定是否加值。

### 55. 「題供」漏過寫稿禁詞，FWAY-107 首次發布即帶錯字

- **發生什麼：** 2026-12-07 FWAY-107 的第一次發布 commit `f858eb3c`，正文已寫「題供的來源檔」；同次保存的 `data/editorial-briefs/FWAY-107.json` 也有同句。後來 retry-media commit `a26e5a9d` 只加媒體欄並更新 hash，沒有重寫或恢復這句。全站搜尋只在 FWAY-107 的已發布正文發現此字；briefs 另有約 24 份含此字。
- **根本原因：** 寫稿提示與 `selection-gate.mjs` 只禁「依題供」，沒有禁單獨的「題供」。現有 `tests/typo-tigong.test.mjs` 只在 `workflow:test` 執行；CI 與發布前 `content:validate` 均未跑它，讓 editorial brief 中的字面進入首次發布正文。
- **現在怎麼擋：** `local-codex-run.mjs` 與 `selection-gate.mjs` 加入單獨「題供」；`scripts/validate-content.mjs` 對所有 review markdown 和 search-content JSON 加 `INTERNAL_TIGONG_COPY` blocker，發布前與 CI 的 `content:validate` 都會擋。CI 另直接跑 `tests/typo-tigong.test.mjs`，`tests/ops-pitfalls.test.mjs` 鎖定本條與接線。FWAY-107 正文只把「題」改成「提」，同步更新審核 hash。
- **還缺什麼：** `data/editorial-briefs/` 的歷史檔及少數 `data/review-quality/` 內部 signal 仍有「題供」；本包不批次改寫歷史編輯資料，後續若重用 brief，仍須由寫稿閘門及發布前檢查把關。

### 56. 作品頁試改標題會碰到來源直譯與正文 H2 的舊驗證

- **發生什麼：** 2026-12-10 第 23 包試改使用官方日文原題的本站譯，並更新頁首與搜尋標題，同時保留已核准的 Markdown 正文。
- **根本原因：** `content:validate` 原本只接受來源檔的直譯，且有 `workTitle` 時要求第一個正文 H2 等於 frontmatter 的 `title`。標題重算核准雜湊的工具也原本不接受改 `workTitle` 或 `translatedTitleZhTw`。其他頁面的卡片與連結引用作品 frontmatter 的 `title`，因此同步改這個欄位會連帶改到試改名單外的網頁。
- **現在怎麼擋：** `data/experiments/layout-pilot-20261210.json` 限定例外。試改標題只更新 `seoTitle` 與 `workTitle`，卡片用的 `title` 沿用 main 的原值。驗證要求官方日文原題、本站譯及試改標題以番號開頭，核准工具仍比對正文與其他欄位。`tests/layout-pilot.test.mjs` 驗證實際頁面及名單外輸出；`tests/content-fail-soft.test.mjs` 的暫存儲存庫也複製名單、讀取模組和五份官方資料，以原有案例驗證名單外的處理。
- **還缺什麼：** 2027-01-07 驗收五頁；其餘頁面依現行標題規則。

### 57. Canary 測試暫存儲存庫漏放草稿預檢檔案

- **發生什麼：** 2026-12-10 第 23 包執行 `npm run validate` 時，Canary 的 checkpoint 恢復測試因找不到 `saved-draft-preflight.mjs` 中止。
- **根本原因：** 正式流程新增了媒體前草稿預檢，但測試的暫存儲存庫仍只有舊流程所需的檔案。
- **現在怎麼擋：** `tests/canary-isolation.test.mjs` 使用真實預檢模組，並在模擬 checkpoint 中恢復作品草稿與搜尋內容，接著驗證流程可走到發布。
- **還缺什麼：** 若預檢再新增輸入，須同步補進暫存儲存庫。

### 58. 套用新版面時，既有作品內容跟著被隱藏

- **發生什麼：** 2026-12-10，第 23e 包比對 PR #350 和 `origin/main` 的建置結果時發現，DOKS-690 少了選片補充資料（番號別寫法、八筆演員作品時間軸及共演與常合作片商），WA-597 少了評分總分及同演員差異度，四個新套用 v0.3 版面的作品頁也少了頁首日文原題列。
- **根本原因：** 試改名單併入 `isBestAnswerTrial` 後，同一個條件同時啟用了新版面功能與 v0.3 原本的區塊隱藏規則。
- **現在怎麼擋：** 番號無連字號寫法、查資料捷徑和展開作品資料仍由兩份名單共同啟用。頁首日文原題、選片補充資料和評分項目的隱藏條件只看原有 v0.3 名單。`tests/layout-pilot.test.mjs` 檢查建置產物的日文原題、時間軸、共演資料及評分。
- **還缺什麼：** 若後續再擴大試改名單，仍須逐頁比對建置前後的區塊；現有回歸測試涵蓋本次五頁。

### 59. 人物資料的推估值可能流入 JSON-LD

- **發生什麼：** 2026-12-10 站主定案，人物資料完全找不到來源時，頁面可在數字後標「（推估）」，結構化資料（JSON-LD）不得包含推估值。當時只有文字規則，建置流程沒有檢查。
- **根本原因：** 頁面可見文字和 JSON-LD 都可能使用同一筆人物資料，原有建置後檢查也沒有掃描 JSON-LD 裡的「推估」標記。
- **現在怎麼擋：** `npm run validate` 在建置後執行 `scripts/validate-estimated-jsonld-postbuild.mjs`，掃描 `dist/` 內所有 HTML 的 JSON-LD 原文與解析後的字串（含巢狀物件與陣列）。命中「推估」或 JSON 解析失敗時列出檔案和該段內容並回傳失敗。`tests/estimated-jsonld.test.mjs` 涵蓋可見文字放行、巢狀與 Unicode 跳脫的推估值，以及無效 JSON。
- **還缺什麼：** 未標「推估」的數字仍須由資料查核確認來源。

### 60. 發布檢查在日期否定句、JSON 跳脫和連結寫法上誤判

- **發生什麼：** 2026-12-10 第 31 包以本機語料重現四個案例。「來源檔日期不可理解為配信開始日」與大寫 `SPONSORED` 遭誤擋。以 Unicode 跳脫寫入搜尋內容的「題供」，以及缺少 sponsored 的 `//cc18.tv/`，原本都會通過。
- **根本原因：** 日期正則從「不可」的「可」開始配對，搜尋內容檢查讀取原始 JSON 字面，外連分類未解析 `//` 開頭的網址，且比對 rel 時區分大小寫。
- **現在怎麼擋：** 日期檢查辨認「不可理解為」，搜尋內容先解析 JSON，外連檢查解析 `//` 網址並依 HTML 的 rel 詞元比對。案例收在 `tests/fixtures/publish-check/`，由 `content-fail-soft.test.mjs` 與 `outbound-link-policy.test.mjs` 執行。
- **還缺什麼：** 付費網域與聯盟參數仍依第 54 條的清單維護。此次驗證範圍為本機測試與建置。

### 61. 舊頁片長檢查把版本差額和實體版片長算進配信版

- **發生什麼：** 2026-12-07 OldFix 的兩輪全站驗證分別在 SSIS-270、PRIAN-058 的片長檢查失敗。兩輪各以 exit 3 結束，第二輪觸發 AUTO STOP。
- **根本原因：** 句子含 FANZA 時，舊檢查會把未辨識的分鐘數當成配信版。DVD 與 Blu-ray 的合併標示，以及「相差 19 分鐘」的版本差額都被誤算。舊檢查還會依數值排除已標版本的片長，可能連同句內錯引的同一個數字一起略過。
- **現在怎麼擋：** `tests/body-runtime-alignment.test.mjs` 依文字位置略過明載的實體版片長和版本差額，繼續核對同句出現的配信版片長。迴歸案例同時驗證正確寫法會通過，以及把其他數字誤寫成配信版片長仍會被擋。
- **還缺什麼：** 2026-12-07 的快照保留在 OldFix 的 `round-snapshots`，當時轉入人工池的草稿待人工複核。

### 62. 本機 Editorial 快取版本相符但缺少執行檔（2026-12-27）

- **發生什麼** hourly 自 01:40 起在 Wrangler D1 載入 Miniflare 時失敗。相同快取也缺 Vite 的 `client.mjs`，完整驗證因此無法建置。
- **根本原因** 快取保留了擁有者標記和套件 manifest，卻缺少 `workerd.exe` 和其他執行所需檔案。Bootstrap 只核對三個 manifest 的版本，於是每輪都重用損毀的快取。
- **現在怎麼擋** `local-codex-bootstrap.mjs` 在重用前檢查 Vite 的 client 檔、載入 Cheerio 和 Miniflare，並執行 `workerd --version`。損毀時先在暫存目錄安裝並驗證，再交替快取。`--preflight` 則回傳 exit 2 與具體原因。迴歸案例收在 `tests/local-codex-bootstrap-package-manager.test.mjs`。
- **還缺什麼** 快取的目錄修改時間為 00:56。現有紀錄無法確認是哪個程序移除了檔案。維修紀錄位於 `cc18-ops/briefs/fix-20261227-editorial-deps-DONE.md`。

### 63. 產生的搜尋索引與待補姓名清單發生合併衝突

- **發生什麼：** 2026-12-29，PR #609 一天內多次與 main 的搜尋索引發生合併衝突。
- **根本原因：** 主線每次發布新文章都會更新搜尋索引。PR #609 也會依核准姓名更新同一份索引，兩邊同時寫入產物。
- **現在怎麼擋：** 自動產生的檔案（例如 `data/search-index-v1.json`、`data/localization/pending-actress-names.json`）有合併衝突時，先合妥雙方的來源資料、姓名證據、程式與測試，再依序執行 `npm run search-index:build` 和 `npm run localization:pending`。禁止手動挑選 ours 或 theirs。PR #609 的背景腳本即使沒有衝突也重跑這兩個指令，並在推送前執行 `npm run search-index:check`。
- **還缺什麼：** 目前由 PR #609 的腳本處理。若其他 PR 遇到同類衝突，仍須按本條重建並驗證。

### 64. 封面評分沒有隨排程發布（2026-12-29，CJ-82）

- **發生什麼** 12/24 的 253 個評分番號到 12/29 仍相同。12/29 的資料變更重審既有番號。12/28 補收 IPZZ-134 已產生 checkpoint，但當輪紀錄明寫未保存封面資料。
- **根本原因** 本機提示要求寫共用封面 JSON。Hourly 與 Backfill 的 Editorial runner 只接收稿件 JSON，checkpoint 與 Publisher 沒有共用評分檔。OldFix 單頁提示限改正文，最終驗證、復原和提交也只接收指定作品檔。
- **現在怎麼擋** 新評分寫入作品的 official-facts，隨既有 checkpoint 或 OldFix PR 流程送驗。寫入前核對保護名單，並拒絕覆寫評分。總分、圖源及成人證據欄位由 official-facts 驗證檢查，發布程式在驗證前向總檔只追加未評分的已發布番號。舊頁補強合併後由下一輪正常發布同步。排程測試驗證重跑與發布路徑。評分規則集中在 [封面還原度採集與評分](cover-rating-rules.md)。
- **還缺什麼** 合併後同步四份本機提示，抽查三條排程自然產出的下一筆合格評分。實際圖檔和成人證據仍由採集人員或有能力核對的工具查證。

### 65. 舊頁補強 CI 的待補姓名測試有時無法讀取結果（2026-12-31）

- **發生什麼** PR #658 的 CI run 52853638982 在 `pending-actress-names.test.mjs` 報 `Unable to deserialize cloned data`。
- **根本原因** Node 22 的測試子程序以同一條 stdout 傳送測試結果與普通輸出。收集器在測試程序中印出中文狀態，可能觸發 runner 的訊息解析問題。相關紀錄見 [Node.js #64061](https://github.com/nodejs/node/issues/64061)。
- **現在怎麼擋** 直接呼叫收集器時以回傳值提供筆數與更新狀態，命令列照常印摘要。測試仍核對兩次寫入的結果及穩定性。
- **還缺什麼** 仍由 CI 驗證各舊頁分支的內容檢查。#493 的 DLDSS-581 另有對照組內容凍結限制。

### 66. 合併閘門錯過空檔、誤判 UNKNOWN，#661 追不上 main（2027-01-01）

- **發生什麼** 00:51 至 12:01 的 20 次合併閘門有 19 次遇到排程鎖。快速合併把 GitHub 的 `mergeable=UNKNOWN` 當成不可合併。#661 每次跟進 main 都遇到產生檔衝突，推送又卡在缺少完整建置成品。
- **根本原因** 閘門固定在每小時 :51 和 :01 啟動，先同步舊頁 PR 才查鎖，與 hourly、backfill 的持鎖時間重疊。GitHub 需要時間計算可合併性。#661 原流程把內容同步與成品驗證都放在推送前。
- **現在怎麼擋** MSI 的 `CC18-MergeQueue` 每 10 分鐘找一次空檔，鎖與 Content pipeline 都空才逐張以已審 head 合併，三小時無空檔就告警。`UNKNOWN` 每隔 5 秒重查，最多 4 次。`pr661-resync-v2.mjs` 只接受白名單內的產生檔衝突，機械重算並核對其餘差異與已審內容完全一致。快速檢查通過即可推送，成品驗證通過才解除保留。日後重新同步時，排除產生檔的差異 SHA256 相同即可沿用該次成品驗證。
- **還缺什麼** 佇列遇到已審 head 或變更檔清單失配會告警，留待複審。上線紀錄見 MSI 的 `cc18-ops/briefs/cj82-merge-queue-20270101-DONE.md`。

### 67. 新來源署名讓每小時 Editorial 重複卡在同一部（2027-01-02）

- **發生什麼** MIDA-913 自 05:40 起連續五輪在來源名稱檢查失敗。記錄在 `cc18-ops/hourly/logs/run-20270102-054003.log` 至 `run-20270102-094003.log`。
- **根本原因** 新的來源快照使用「井上桃」，既有人物總表只記「井上もも」。既有姓名定案已有「井上桃」，但尚未登錄到來源署名驗證使用的總表。原重試每小時重新領取同一筆高優先工作。
- **現在怎麼擋** 同一 stable actor ID 登錄兩種實際來源署名及核准中文主名。Hourly 對可歸因的單件錯誤持續計數，第三次（或已達既有嘗試上限）轉人工待審，寫入番號、原因與次數並繼續選片。系統錯誤仍回報排程失敗。迴歸測試為 `source-preflight.test.mjs` 與 `hourly-work-review.test.mjs`。
- **還缺什麼** 待審作品修正後，可用 `node scripts/editorial/requeue-hourly-review.mjs MOVIE-ID` 恢復領取。指令只恢復 Hourly 標記待審的 Editorial 工作。

## 怎麼使用這份紀錄

1. 開工先讀本檔與 `AGENTS.md` 開工必讀。
2. 新踩到的坑：補一條，寫清四段，並註明日期與 PR／紀錄檔。
3. 修好程式擋之後：把「修正中」或「還缺什麼」改成測試名稱或腳本名稱，不要刪掉歷史。
4. 能小範圍安全補檢查時就補；不要改排程時刻，不要動 `functions/exclusion-ids.js`，不要動 slothub。


## 2026-12-12 三條排程的單件失敗

單部異常只隔離該部，排程繼續。只有系統性錯誤才停機。

- 整點發文反覆試同一篇，整輪顯示失敗。發布前檢查必須有能歸給本部的診斷，涉及全站檢查時，同一檢查還要在原始 commit 跑綠。若來源標籤等其他頁變紅，留給全站排查。首筆經確認的作品錯誤寫入 D1 的 `last_error_code`，前綴為 `PUBLISH_WORK:`，第二次連續的作品錯誤轉 `blocked`。已隔離的作品從自動候選查詢消失，排程摘要列番號與原因。站主確認 checkpoint 修正後，可用 `node scripts/publish/requeue-quarantined.mjs <番號>` 重設該筆 publish job。Git、部署與無法歸因的檢查錯誤仍讓排程顯示失敗。
- Backfill 單次入隊前缺欄造成 1/1 的錯誤率。 `enqueue-one.mjs` 先用本站及 FANZA 資料補日期，單筆缺項以 exit 7 寫入 `manual-pool.json`。快取和新選片都跳過人工池。作品資料錯誤不列入系統錯誤率。
- OldFix 把已還原、已移到人工池的頁面算成系統失敗，兩次便寫 STOP。 `checkAndIsolatePages` 只隔離明確造成檢查失敗的頁面，重驗其餘頁面，exit 6 由 wrapper 記入警報與 heartbeat。無法歸因、Git 與開 PR 失敗仍走原有故障處理。
- `page-title-preflight.mjs` 在完整 postbuild 驗證前比對實際渲染的作品、標籤、系列和演員頁標題，列出撞題路徑。作品產稿沿用番號識別，已有渲染索引時會先用番號調整新稿撞題。來源標籤同名的修正由 PR #439 負責。

### 2026-12-23 女優頁同名與站內搜尋

- **發生什麼** 巴煇的兩個人物頁依站主定案使用相同 title，直接貼含括號的中日名稱也曾搜不到人物。
- **根本原因** 標題預檢會擋下所有撞題，搜尋原先逐一比對單一名稱欄位。
- **現在怎麼擋** 撞題例外只接受核准的兩個人物網址和指定標題。站內搜尋用去括號的中日名稱比對，合併搜尋結果時仍使用 stable actor ID。
- **還缺什麼** 兩頁身分留待站主決定。部署後抽查排程頁面與站內搜尋。
