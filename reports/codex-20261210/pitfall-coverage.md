# 踩坑檢查逐條盤點

依 repo 執行入口和紀錄的「現在怎麼擋」核對可追溯的程式與測試。

| 編號 | 事件 | 狀態 | 程式／測試 | 剩餘範圍 |
| --- | --- | --- | --- | --- |
| 1 | 官方資料抓到另一部作品，只記警告仍寫入（修正中） | 無可核對的 repo 自動檢查 | — | 紀錄未附可查證的測試；需另取得執行入口或樣本。 |
| 2 | DVD 版來源連結與串流版混在一起；DVD 分鐘寫進 FANZA 現代連結句 | 無可核對的 repo 自動檢查 | — | 紀錄未附可查證的測試；需另取得執行入口或樣本。 |
| 3 | Windows 清暫存資料夾遇到 EBUSY，hourly 當掉且沒寫 END | 既有實作／檢查 | scripts/lib/remove-temp-tree.mjs | 紀錄指出的實作或測試均在 repo；另以實測範圍為準。 |
| 4 | backfill 抓候選逾時 | 無可核對的 repo 自動檢查 | — | 本機 backfill 執行器尚未納入 repo。 |
| 5 | OldFix 連續失敗寫出 AUTO_STOP | 無可核對的 repo 自動檢查 | — | 需本機 STOP 與警示狀態。 |
| 6 | QA 擋下 invented_performer_identity（FTHT-375，17:40） | 無可核對的 repo 自動檢查 | — | 紀錄未附可查證的測試；需另取得執行入口或樣本。 |
| 7 | 內容篩選過嚴，一度擋掉 500 多頁 | 無可核對的 repo 自動檢查 | — | 紀錄未附可查證的測試；需另取得執行入口或樣本。 |
| 8 | UDN 密碼過時、超過 3 天要重新登入；張貼曾自行跳過題材；發文頁 404 | 無可核對的 repo 自動檢查 | — | 需實際登入 UDN。 |
| 9 | Grok Bot 額度用完，排程中斷 | 無可核對的 repo 自動檢查 | — | 需讀供應商帳戶即時額度。 |
| 10 | 合併時段與 merge commit 規則 | 無可核對的 repo 自動檢查 | — | 時機取決於本機鎖和外部任務。 |
| 11 | squash 合併讓 lastmod 檢查變紅 | 既有實作／檢查 | tests/work-lastmod.test.mjs | 紀錄指出的實作或測試均在 repo；另以實測範圍為準。 |
| 12 | 把不同日期混成一個「發行日」（CNSTV-044 等） | 無可核對的 repo 自動檢查 | — | 紀錄未附可查證的測試；需另取得執行入口或樣本。 |
| 13 | 舊式 DMM 連結仍可點，或與已核實的現代 FANZA 連結並存 | 既有實作／檢查 | tests/body-runtime-alignment.test.mjs | 紀錄指出的實作或測試均在 repo；另以實測範圍為準。 |
| 14 | 抓取失敗就把上次已核實的資料清掉 | 無可核對的 repo 自動檢查 | — | 紀錄未附可查證的測試；需另取得執行入口或樣本。 |
| 15 | 把單次發布逾時當成整輪失敗，寫入 backfill STOP | 無可核對的 repo 自動檢查 | — | 紀錄未附可查證的測試；需另取得執行入口或樣本。 |
| 16 | 用錯編碼讀檔，誤判成亂碼 | 無可核對的 repo 自動檢查 | — | 需核對實際 shell 讀檔編碼。 |
| 17 | GitHub Actions 的 CI 沒有立刻建立 run，又無法手動重跑 | 無可核對的 repo 自動檢查 | — | 依 GitHub 實際排隊情況。 |
| 18 | main 上既有作品檢查變紅，會卡住其他本來無關的 PR | 無可核對的 repo 自動檢查 | — | 紀錄未附可查證的測試；需另取得執行入口或樣本。 |
| 19 | 官方演員名單把多人連寫收成一筆，頁面連錯人，CI 的出演連結檢查變紅 | 無可核對的 repo 自動檢查 | — | 紀錄未附可查證的測試；需另取得執行入口或樣本。 |
| 20 | 「既有官方頁」片長標注正則把三位數分鐘截成兩位 | 無可核對的 repo 自動檢查 | — | 紀錄未附可查證的測試；需另取得執行入口或樣本。 |
| 21 | hourly 在合併準備中途把新頁寫進 main，讓本來已綠的檢查再變紅 | 無可核對的 repo 自動檢查 | — | 需本機排程的競爭狀態。 |
| 22 | 背景工作跑太久，容易被中斷，變更還沒提交就沒了 | 無可核對的 repo 自動檢查 | — | 取決於背景執行工具。 |
| 23 | 官方演員欄把署名與「現用名（署名）」或括號別名並列，同一人連結超過上限 | 無可核對的 repo 自動檢查 | — | 紀錄未附可查證的測試；需另取得執行入口或樣本。 |
| 24 | 每小時發布不跑 postbuild 與百科測試，會紅的頁可以直接進 main | 既有實作／檢查 | tests/ops-pitfalls.test.mjs | 紀錄指出的實作或測試均在 repo；另以實測範圍為準。 |
| 25 | 百科測試寫死公開作品數，新發布一出 CI 就紅 | 無可核對的 repo 自動檢查 | — | 紀錄未附可查證的測試；需另取得執行入口或樣本。 |
| 26 | 固定合併時段被 backfill :52–:09 與整點後的發布吃掉 | 無可核對的 repo 自動檢查 | — | 受實際任務時間影響。 |
| 27 | 長時間等待合併的背景工作會被中斷，錯過本來可合的空檔 | 無可核對的 repo 自動檢查 | — | 受背景工具執行週期影響。 |
| 28 | 合併閘門被 STOP 檔靜默暫停數小時 | 無可核對的 repo 自動檢查 | — | STOP 由本機閘門讀取。 |
| 29 | 合併閘門解析 gh JSON 失敗，已綠的 oldfix PR 整晚不合 | 無可核對的 repo 自動檢查 | — | 合併閘門腳本不在 repo。 |
| 30 | OldFix 因別頁既有檢查紅 AUTO STOP 約 33 小時，且沒有警示 | 無可核對的 repo 自動檢查 | — | OldFix 失敗與告警依本機狀態。 |
| 31 | FANZA 候選缺廠商前綴，寫稿前刷新查不到商品 | 無可核對的 repo 自動檢查 | — | 紀錄未附可查證的測試；需另取得執行入口或樣本。 |
| 32 | PowerShell 5.1 用管線把中文工單餵給 Codex，工單變「?」，Codex 直接 SKIP | 無可核對的 repo 自動檢查 | — | PowerShell 啟動器位於 repo 外。 |
| 33 | 寫稿前刷新程式會改寫既有 official-listings 附檔，可能蓋掉先前核對紀錄 | 無可核對的 repo 自動檢查 | — | 紀錄未附可查證的測試；需另取得執行入口或樣本。 |
| 34 | 寫稿提示詞允許「來源檔日期可理解為配信開始日」，和 web-sources 的規則相反 | 既有實作／檢查 | scripts/editorial/local-codex-run.mjs、scripts/editorial/lib/source-date-type-inference.mjs、scripts/validate-content.mjs、tests/source-date-type-inference.test.mjs | 紀錄指出的實作或測試均在 repo；另以實測範圍為準。 |
| 35 | 百科測試仍把高橋聖子的公開作品數寫死為 0，發布前檢查擋掉 6 部她的作品 | 既有實作／檢查 | tests/encyclopedia-work-count-guard.test.mjs、scripts/publish/process-d1-one.mjs | 紀錄指出的實作或測試均在 repo；另以實測範圍為準。 |
| 36 | 女優中文名查核不能只採信雙 AI，搜尋別名也不能升格成顯示名（2026-12-04） | 無可核對的 repo 自動檢查 | — | 紀錄未附可查證的測試；需另取得執行入口或樣本。 |
| 37 | 新增已驗證別名後，Person Schema 固定白名單未同步（2026-12-04） | 無可核對的 repo 自動檢查 | — | 紀錄未附可查證的測試；需另取得執行入口或樣本。 |
| 38 | 百科樣板假設每份資料都完整，新資料缺欄位就露出空白或 undefined；已發布正文殘留內部用語 | 無可核對的 repo 自動檢查 | — | 紀錄未附可查證的測試；需另取得執行入口或樣本。 |
| 39 | main 上有一頁測試紅，OldFix 連續 11 輪寫好的頁（15 頁）全部出不了貨，且無人知道 | 無可核對的 repo 自動檢查 | — | 需本機 OldFix 日誌。 |
| 40 | 磁碟滿了，整點發布與 OldFix 同時失敗，而且錯誤訊息看起來像別的問題 | 無可核對的 repo 自動檢查 | — | 磁碟空間依主機即時狀態。 |
| 41 | 合併閘門只排在 :51 與 :01，剛好撞上整點發布與 backfill，11 小時一個空窗都沒有；且舊分支的綠燈沒對現在的 main | 無可核對的 repo 自動檢查 | — | 需實際本機排程與鎖檢查。 |
| 42 | 寫稿前刷新把兩位演員連成一個「名字」，整批檢查全綠，建置後檢查才紅 | 既有實作／檢查 | tests/official-facts-performer-concat.test.mjs | 紀錄指出的實作或測試均在 repo；另以實測範圍為準。 |
| 43 | 整點發布把「同一句混寫 DVD 與 FANZA 片長」的新頁直接推進 main，OldFix 又被別頁紅燈卡住 | 既有實作／檢查 | tests/publisher.test.mjs | 紀錄指出的實作或測試均在 repo；另以實測範圍為準。 |
| 44 | 「要日本 IP 才查得到」的清單裡，一半其實是程式少了 FANZA 前綴，台灣 IP 就查得到 | 既有實作／檢查 | tests/fanza-cid-candidates.test.mjs、scripts/editorial/scan-fanza-cid.mjs | 紀錄指出的實作或測試均在 repo；另以實測範圍為準。 |
| 45 | 官方簡介用「J●」遮蔽 JK，Editorial 拒絕被算成錯誤率，補舊作品排程整段停住 | 無可核對的 repo 自動檢查 | — | 紀錄未附可查證的測試；需另取得執行入口或樣本。 |
| 46 | 站內連結沒問題，但約 1000 個 noindex 頁分走連結；正文有指向不存在頁面的連結 | 既有實作／檢查 | scripts/seo/internal-link-audit.mjs、scripts/postbuild-seo.mjs | 紀錄指出的實作或測試均在 repo；另以實測範圍為準。 |
| 47 | 中文片名藏在收合區、女優別名只開放 5 人，台灣人搜中文譯名時找不到我們 | 既有實作／檢查 | src/lib/work-display-titles.mjs、scripts/postbuild-seo.mjs、tests/work-display-titles.test.mjs、tests/performer-localization.test.mjs、tests/performer-catalog.test.mjs | 紀錄指出的實作或測試均在 repo；另以實測範圍為準。 |
| 48 | 資料到底齊不齊沒有程式量得出來；中文名來源混成一種；排程用的 refresh 程式是 repo 外的副本 | 既有實作／檢查 | scripts/data/data-completeness-audit.mjs、tests/data-completeness.test.mjs | 紀錄指出的實作或測試均在 repo；另以實測範圍為準。 |
| 49 | OldFix 排程跑的是 repo 外的 refresh 副本，官方資料保護沒套到 | 既有實作／檢查 | scripts/editorial/oldfix-refresh-page-facts-wrapper.mjs、scripts/editorial/lib/assert-refresh-facts-source.mjs、tests/refresh-facts-retain.test.mjs | 紀錄指出的實作或測試均在 repo；另以實測範圍為準。 |
| 50 | Gemini 只有最低檔（4 Hydrogen）肯回答成人題；一次貼整批長清單，它會停止上網、全部回「找不到」 | 既有實作／檢查 | scripts/data/merge-second-opinion.mjs、tests/merge-second-opinion.test.mjs | 外部模型的行為與可用級別易變。 |
| 51 | 共用別的目錄的 node_modules，版本會和 package-lock 對不上，本機 build 看起來像壞掉 | 既有實作／檢查 | scripts/astro-build.mjs、scripts/ops/assert-lockfile-install.mjs、tests/ops-lockfile-install.test.mjs | 紀錄指出的實作或測試均在 repo；另以實測範圍為準。 |
| 52 | 無掛名題單仍要求「官方署名證據」，GPT 整批只好答「找不到」 | 既有實作／檢查 | scripts/data/research-prompt-rules.mjs、scripts/data/render-research-batches.mjs、tests/research-prompt-rules.test.mjs | 紀錄指出的實作或測試均在 repo；另以實測範圍為準。 |
| 53 | 「一次一張 PR」被誤解成別張開著就不能合 | 既有實作／檢查 | tests/ops-pitfalls.test.mjs | 測試可保護用語，合併操作依人工。 |
| 54 | 發布檢查把經紀公司資料來源當成付費連結，4 篇排程全數沒上線 | 交由 pkg31 | src/lib/outbound-link-policy.mjs、tests/outbound-link-policy.test.mjs | 紀錄指出的實作或測試均在 repo；另以實測範圍為準。 |
| 55 | 「題供」漏過寫稿禁詞，FWAY-107 首次發布即帶錯字 | 交由 pkg31 | scripts/validate-content.mjs、tests/typo-tigong.test.mjs、tests/ops-pitfalls.test.mjs | 紀錄指出的實作或測試均在 repo；另以實測範圍為準。 |

本次新增 "tests/ops-pitfalls.test.mjs" 守門案例，驗證直接發布的建置、證據與搜尋建置後檢查、片長一致性測試的執行順序（第 24、43 條）。
