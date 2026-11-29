# Codex 平行改寫指令（尚未啟動）

狀態：清單已備妥，**等上層確認後才開始**。不要在確認前開線改稿。

工作目錄：本機 `C:\Users\User\cc18-ops\` 下的 cc18 repo，或已授權的同一套 checkout。完成後開 PR，不要直接推 `main`（除非站主另有與 #37–#42 相同的合併授權且 CI 已通過）。

## 硬規則

- 不得刪除、下架或取消發布任何已上線頁面。排除清單裡的作品不改寫、也不下架。
- 排除標準不變：只有來源原文明確把角色寫成高中生、中學生、小學生、小女孩或未成年時才排除；稱呼、形容詞、制服、JK 扮演、「班上／同級生／學生時代」不得推論為未成年。
- 官方露骨原題、系列名可留在作品資料區；正文只用場景、外形與品質標籤。用語與人物資料以 `seo/CONTENT-RULES.md` 為準：官方原題／簡介／標籤中的女子校生、JK、制服照原文保留；自寫可用校園劇情、學園設定、制服角色扮演等，但不可寫幼女、不可把演員本人說成未成年，也不可主動加蘿莉、JK。官方公開的生日、年齡、身高、三圍、罩杯可照寫並標來源。在顯示名規則定案前，不改 title、seoTitle、socialTitle 或 H1。
- 不得假裝看過（分鐘、鏡位、表情、聲音、節奏、演出實感）。不得發明官方欄位；抓取失敗要保留舊值。
- 日期要標類型；片長要標版本。不能把本站來源檔日期逕稱為上片日、DVD 日或配信日。
- 禁止內部用語：企劃構想資料、來源名稱線索、來源題材資料、依題供、目前沒有足夠的分散影片引用、執行環境未能開啟外部頁面，以及 core_source_concept、creative_seed_brief、safe_title_signals、topic_elements。
- 不要改 `automation.toml` 或站主排程設定。不要改 `source_snapshot_hash`（除非來源檔真的變了）。改完正文必須更新 `data/review-quality/<ID>.json` 的 `review_sha256`。
- 決策卡（`data/search-content/<ID>.json`）必須和正文一致，推薦作品要跟正文比較對象對上。
- 若改了 `editorialAngle`，其他作品頁的同演員時間軸會跟著變，改完要抽查引用頁。

## 寫作驗收（v1.3）

必要區塊：能認出番號與設定的導讀、只適用本片的解讀、一項可挑選或避開的取捨、可核對的作品資料與出處。必要區塊寫完即可，不要灌水。正文少於 400 個中文字須寫 `shortBodyReason`。四項選片資料評分仍寫在 frontmatter，前台已改到頁面下方補充區，不當作好不好看的排名。標準詳見 `seo/knowledge/upgrade-standard.md` 與 `prompts/review-writer.md`。

## 各線第一波（每線 20 篇）

### 線 1（full, impressed_clean, priority）

HUBLK-081, DOKS-690, DSOD-114, FNS-233, MUDR-406, MVSH-006, MMPB-144, MNGS-079, DAM-067, FNS-271, MVG-171, ORECZ-724, RKI-750, XVSR-906, ABF-389, ABF-395, ABF-398, ABF-403, ADN-813, AVK-018

### 線 2（full）

AVSA-462, BBAN-612, BOKD-322, CEMD-899, CMV-212, DLDSS-537, DLDSS-538, DLDSS-562, DLDSS-564, DOJN-033, DOKS-693, DSOD-061, DSOD-096, DSOD-097, DSOD-105, DSOD-109, DSOD-112, DSOD-117, DSOD-118, DSOD-125

### 線 3（full）

DSOD-136, EKDV-830, EKDV-831, EKDV-834, EROFV-400, EWDX-622, FNS-265, FNS-267, FNS-268, FNS-269, FSBK-030, FTHTD-227, GVG-362, GVH-885, GVH-895, HEYZO-3970, HEZ-933, HMN-905, HNHU-221, HNMG-003

### 線 4（full）

HODV-22112, HODV-22120, HUNTC-592, HUNTC-642, HUNTC-650, IDPC-006, IDPC-008, IENF-459, IESP-764, IPZZ-965, IPZZ-968, IPZZ-971, IPZZ-984, JUR-890, JUR-897, KUSE-045, MADV-643, MADV-646, MARN-007, MARR-014

後續波次與完整 ID 見 `batches.json`。對照組 30 篇絕對不要改：

YST-360、EBWH-384、HMN-913、SNOS-455、SNOS-386、START-666、BBAN-613、UMAN-017、BBAN-614、IPZZ-970、WAAA-694、WAAA-701、HSODA-132、NHDTC-245、HNHU-217、PYM-577、MIDA-776、WAAA-706、JERA-050、DDK-241、JIMMY-009、PPV-4977601、PRWF-016、MIDA-744、START-633、OAE-315、T-3800071、FNS-254、MIMK-291、TPNS-037

試改三篇已在規則 PR 裡完成，不要重複開改：DVMM-457、PPPE-453、SDDE-773。

## 預估

待改 593 篇，4 線並行、每線每波 20 篇，約 8 波。若確認後今天要儘量改完，需 4 條 Codex 線連續接力；單線估每篇 10–20 分鐘，一波約 3–7 小時，全部約 1–2 個工作日（視官方頁能否讀取與衝突稿量而定）。無法在當天完成時，優先改與有曝光頁必須先完成，其餘舊稿按波次繼續，對照組始終不動。

