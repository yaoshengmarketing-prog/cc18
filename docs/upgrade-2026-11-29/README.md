# 舊稿升級分組（2026-11-29，台灣時間 UTC+8）

GSC 基準檔：`data/gsc-baselines/jav-com-tw-2026-11-29.json`（Windsor.ai，`sc-domain:jav.com.tw`）。日資料最後一天是 2026-11-27。站點總量以 date 列為準：28 天點擊 4、曝光 50；90 天點擊 4、曝光 59。逐頁比較請用該檔的 page 列。

本批 **還沒開始** Codex 平行改寫。等上層確認分組與三篇試改後才啟動。

## 規模

- 已發布作品頁 655 篇（v1 199、舊稿 456；作品檔另有排除清單 32 筆，其中已發布 32 篇不改寫正文；依既有排除流程處理公開列表與路由）
- 試改完成 3 篇；優先改 8 篇；對照組 30 篇；其餘今天也改：完整升級 392、v1 對齊 193
- 待改隊列共 593 篇，分 8 波、每波最多 4 線、每線 20 篇

## 試改完成（本 PR）

- [DVMM-457](https://jav.com.tw/works/dvmm-457/): 矛盾全文重寫（舊識重逢報復、官方發售日／125 分／監督、釋愛麗絲＝釈アリス）
- [PPPE-453](https://jav.com.tw/works/pppe-453/): 精簡對齊（修正「明確場景」矛盾、拿掉正文重複評分段、決策卡改對 PPPE-442 與 DSOD-136）
- [SDDE-773](https://jav.com.tw/works/sdde-773/): 薄稿回修（去掉「依題供」、H1／導讀補番號、來源系列「部屋結界」標為待官方核實、決策卡對齊 NSODN-028 與 PKPD-434）
- [HUNTC-659](https://jav.com.tw/works/huntc-659/): 既有 v1 稿補上「適合／不適合」取捨句，讓新 QA 門檻能通過；不是試改代表作。

## 優先改（有曝光，且有錯誤、矛盾、禁用用語或決策卡明顯失真）

有 28 或 90 天作品頁曝光，且存在錯誤矛盾、禁用內部用語、簡介被低估，或決策卡仍是套用句／story_density 與簡介不符。已在本批試改完成的 DVMM-457 不列入待改優先清單。有曝光但正文乾淨的頁今天仍改，排在其餘組最前，不進對照組。

- [HUBLK-081](https://jav.com.tw/works/hublk-081/)（28 天曝光 2.0、點擊 1.0，legacy）: 28／90 天有曝光與點擊；正文洩漏 core_source_concept、creative_seed_brief、safe_title_signals、topic_elements，且把辨識點寫成「不是完整劇情」，但來源簡介其實有很長的校園階層與心理操控前提。
- [DOKS-690](https://jav.com.tw/works/doks-690/)（28 天曝光 1.0、點擊 0.0，selection-analysis-v1）: 28／90 天有曝光；正文已較清楚寫合輯限制，但決策卡 thesis 仍出現禁用內部用語「目前沒有足夠的分散影片引用」。
- [DSOD-114](https://jav.com.tw/works/dsod-114/)（28 天曝光 1.0、點擊 0.0，legacy）: 28／90 天有曝光；決策卡 thesis 是套用句「企劃呈現與觀看取向，這是本作最直接且可供比較的選片判斷」，沒有反映本片簡介。
- [FNS-233](https://jav.com.tw/works/fns-233/)（28 天曝光 1.0、點擊 0.0，legacy）: 28／90 天有曝光；決策卡 thesis 同樣是站內套用句，沒有寫出本片可核對的設定。
- [MUDR-406](https://jav.com.tw/works/mudr-406/)（28 天曝光 1.0、點擊 0.0，selection-analysis-v1）: 28／90 天有曝光；雖已是 v1 正文，決策卡 thesis 仍是套用句，需對齊本片簡介。
- [MVSH-006](https://jav.com.tw/works/mvsh-006/)（28 天曝光 3.0、點擊 0.0，selection-analysis-v1）: 28／90 天有曝光；正文本身已可用，但決策卡 thesis 仍是套用句。同演員時間軸會隨 DVMM-457 的 editorialAngle 更新，仍需檢查決策卡。
- [MMPB-144](https://jav.com.tw/works/mmpb-144/)（28 天曝光 1.0、點擊 1.0，selection-analysis-v1）: 28／90 天有曝光與點擊；正文已寫概念咖啡廳與指名競爭，但 search-content 的 story_density 仍標「低」，和已有簡介不符。
- [MNGS-079](https://jav.com.tw/works/mngs-079/)（28 天曝光 1.0、點擊 1.0，selection-analysis-v1）: 28／90 天有曝光與點擊；正文已依簡介寫攝影棚代班與婚姻隱瞞，但 search-content 的 story_density 仍標「低」。

有曝光但正文未發現上述問題、今天仍要改的頁（不進對照組）：DAM-067、FNS-271、MVG-171、ORECZ-724、RKI-750、XVSR-906。

## 對照組（30 篇，暫不改，留待 4／8 週比較）

從無曝光、非 v1、非排除、非試改、非優先改、且正文沒有禁用內部用語或簡介矛盾的舊稿中，依正文漢字數分成四個四分位，各取 7／8／7／8 篇，共 30 篇，取樣固定（四分位內均勻取點）。有曝光或已知嚴重矛盾的頁一律不進對照組。對照組 4 週與 8 週後再用同一套 GSC 指標比較。

- [YST-360](https://jav.com.tw/works/yst-360/): 251 字，第 1 四分位
- [EBWH-384](https://jav.com.tw/works/ebwh-384/): 284 字，第 1 四分位
- [HMN-913](https://jav.com.tw/works/hmn-913/): 302 字，第 1 四分位
- [SNOS-455](https://jav.com.tw/works/snos-455/): 308 字，第 1 四分位
- [SNOS-386](https://jav.com.tw/works/snos-386/): 318 字，第 1 四分位
- [START-666](https://jav.com.tw/works/start-666/): 325 字，第 1 四分位
- [BBAN-613](https://jav.com.tw/works/bban-613/): 339 字，第 1 四分位
- [UMAN-017](https://jav.com.tw/works/uman-017/): 349 字，第 2 四分位
- [BBAN-614](https://jav.com.tw/works/bban-614/): 373 字，第 2 四分位
- [IPZZ-970](https://jav.com.tw/works/ipzz-970/): 409 字，第 2 四分位
- [WAAA-694](https://jav.com.tw/works/waaa-694/): 492 字，第 2 四分位
- [WAAA-701](https://jav.com.tw/works/waaa-701/): 531 字，第 2 四分位
- [HSODA-132](https://jav.com.tw/works/hsoda-132/): 599 字，第 2 四分位
- [NHDTC-245](https://jav.com.tw/works/nhdtc-245/): 676 字，第 2 四分位
- [HNHU-217](https://jav.com.tw/works/hnhu-217/): 715 字，第 2 四分位
- [PYM-577](https://jav.com.tw/works/pym-577/): 752 字，第 3 四分位
- [MIDA-776](https://jav.com.tw/works/mida-776/): 787 字，第 3 四分位
- [WAAA-706](https://jav.com.tw/works/waaa-706/): 819 字，第 3 四分位
- [JERA-050](https://jav.com.tw/works/jera-050/): 843 字，第 3 四分位
- [DDK-241](https://jav.com.tw/works/ddk-241/): 874 字，第 3 四分位
- [JIMMY-009](https://jav.com.tw/works/jimmy-009/): 898 字，第 3 四分位
- [PPV-4977601](https://jav.com.tw/works/ppv-4977601/): 918 字，第 3 四分位
- [PRWF-016](https://jav.com.tw/works/prwf-016/): 940 字，第 4 四分位
- [MIDA-744](https://jav.com.tw/works/mida-744/): 969 字，第 4 四分位
- [START-633](https://jav.com.tw/works/start-633/): 1006 字，第 4 四分位
- [OAE-315](https://jav.com.tw/works/oae-315/): 1038 字，第 4 四分位
- [T-3800071](https://jav.com.tw/works/t-3800071/): 1061 字，第 4 四分位
- [FNS-254](https://jav.com.tw/works/fns-254/): 1106 字，第 4 四分位
- [MIMK-291](https://jav.com.tw/works/mimk-291/): 1227 字，第 4 四分位
- [TPNS-037](https://jav.com.tw/works/tpns-037/): 1768 字，第 4 四分位

## 其餘今天也改

其餘已發布頁今天也改：舊稿做完整升級，已是 selection-analysis-v1 的做對齊與決策卡檢查。排除清單中的作品不改寫、也不下架。

完整清單見 `groups.json` 的 `remaining_full_upgrade`（392）與 `remaining_light_cleanup`（193）。

## 批次編組

見 `batches.json` 與 `codex-brief.md`。第一波 4 線先消化優先改與有曝光的乾淨頁，再進入其餘舊稿。
