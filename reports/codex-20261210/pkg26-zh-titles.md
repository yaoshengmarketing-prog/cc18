# pkg26 中文片名覆蓋與品質盤點

盤點日：2026-12-10（台北）。範圍包含全部 source-records 與 review（含草稿、既有排除頁只讀）；公開頁另計。這是來源片名覆蓋，不宣稱均為官方中文名或台灣最常見譯名。

## 實際渲染路徑

`src/pages/works/[id].astro` → `workDisplayTitles()`：`display-overrides.works[id].source_title` → `source-records.title` → review `sourceTitle`。中文片名行與 Article.alternateName 使用同一結果。

`translated_title_zh_tw` 全空，但目前不供這行使用；Movie Master 的同名欄只參與卡片 fallback。`official-facts.title_ja` 是日文原題，不能當中文譯名；`official-facts-extra` 的 title_official_zh／title_site_translation／title_source_title 已有資料欄位，但 WorkPublicProfile 尚未渲染這三項。本包不改接線或 title/H1 組成邏輯。

## 前後覆蓋

| 指標 | 前 | 後 |
|---|---:|---:|
| source_records | 941 | 941 |
| review_records | 942 | 942 |
| public_pages | 907 | 907 |
| source_title_present | 941 | 941 |
| explicit_translated_field | 0 | 0 |
| chinese_title_candidates | 938 | 938 |
| visible_chinese_title_lines | 760 | 760 |
| simplified_hints | 5 | 4 |
| quality_review_hints | 15 | 14 |

chinese_title_candidates 僅代表有漢字、非純番號／已知同日文原題；不是人工品質合格數。假名在已知演員名內不列殘留日文；簡體提示用有限字表，語病提示用人工確認的局部模式。全部作品逐筆列在附表，未命中不等於已證明自然流暢或符合市場多數。

## 本次新增與修正

新增中文譯名：0。來源欄沒有空白或純番號。沒有查到可直接採用的新台灣市場譯名，不自行翻譯、補造或把來源標題冒充官方中文片名。既有來源事實與前台片名均保留；未新增又譯。

| 番號 | 修正前 | 修正後 | 依據 |
|---|---|---|---|
| MUDR-409 | 要好女孩子4人的故事 青春闪耀（过夜篇） | 要好女孩子4人的故事 青春閃耀（過夜篇） | [既有來源紀錄](https://cc18.tv/player.php?uuid=nRswsZ07q75&cat=19)；只轉繁體字，不主張市場多數；網路公開資料整理，來源 1 家 |

來源 URL 可由 repo 既存紀錄查核。本次盤點未核對市場用法頻率。

## 品質候選與未改原因

下列為需要後續來源查核的提示。簡體候選若改資料會連動既有 H1，依工單只列報告。混合日文、殘留語病未找到可採用的市場譯名，維持現況；不以模型自行改譯。

| 番號 | 提示 | 處理 |
|---|---|---|
| DSOD-118 | kana-outside-cast | 待公開來源確認譯法／語意 |
| FWAY-106 | same-as-ja | 待公開來源確認譯法／語意 |
| JUR-865 | simplified-hint | 待公開來源確認譯法／語意 |
| MGMQ-173 | wording-review | 待公開來源確認譯法／語意 |
| MMPB-144 | kana-outside-cast | 待公開來源確認譯法／語意 |
| MUKD-589 | simplified-hint | 待公開來源確認譯法／語意 |
| NACT-182 | wording-review | 待公開來源確認譯法／語意 |
| NACT-202 | kana-outside-cast | 待公開來源確認譯法／語意 |
| NSFS-513 | simplified-hint | 轉繁體會改 H1，凍結候選 |
| NVH-091 | simplified-hint | 待公開來源確認譯法／語意 |
| ORECZ-741 | same-as-ja | 待公開來源確認譯法／語意 |
| PRIAN-054 | same-as-ja | 待公開來源確認譯法／語意 |
| SUJI-325 | same-as-ja、kana-outside-cast、wording-review | 待公開來源確認譯法／語意 |
| YST-360 | kana-outside-cast | control |

SUJI-325 為日文／遮蔽字來源題，不能因含漢字算成中文品質合格；語意待人工判定，本包不補寫。NSFS-513 完整轉繁體屬正字候選，須先核准 H1 影響。對台灣最常見譯法未做全市場調查，不能把一家來源宣稱為多數。

## 跳過與保留

`official-minor`：既有 A 級官方原文／標籤有明確年齡或學段字面；只列番號，不補寫。`source-age-review`：只有來源站出現字面，僅暫緩本包修改，不推定真實年齡，也不擴大排除。泛稱學生／大學生／制服、親屬稱謂不列此類。

| 類別 | 番號 |
|---|---|
| official-minor | MDBK-432 |
| source-age-review | ALOG-032、CEAD-763、DEAB-008、DVMM-453、FNEW-024、FNEW-025、FSBK-028、FSBK-030、FTKD-045、HALT-093、HHF-113、IDPC-004、IENF-458、KNMB-131、LOCK-019、LOL-249、MIH-012、MUDR-410、MURIKURI-015、NHDTC-254、NHDTC-258、PIYO-240、PRED-902、SDMM-239、SNOS-339、TENN-052、TENN-054、WAAA-699 |
| control（docs/upgrade-2026-11-29/groups.json） | BBAN-613、BBAN-614、DDK-241、EBWH-384、FNS-254、HMN-913、HNHU-217、HSODA-132、IPZZ-970、JERA-050、JIMMY-009、MIDA-744、MIDA-776、MIMK-291、NHDTC-245、OAE-315、PPV-4977601、PRWF-016、PYM-577、SNOS-386、SNOS-455、START-633、START-666、T-3800071、TPNS-037、UMAN-017、WAAA-694、WAAA-701、WAAA-706、YST-360 |
| retained | CEAD-763、ORECS-725、TKG-003、TKG-004、WAAA-699 |

## 全量逐筆盤點

保留與待審作品不重錄原題；其他標題可由附帶 JSON 與既有 source-records 追溯。`duplicate` 代表已與標題重複而隱藏額外片名行，不代表缺資料；`student` 是現有顯示層規則，本包沒有放寬或擴大。

| 番號 | 狀態 | 公開頁 | 中文片名行（前→後） | 顯示原因 | 保留／待審 | 品質提示（後） |
|---|---|---|---|---|---|---|
| AARM-366 | published | 是 | 0→0 | duplicate |  |  |
| AARM-370 | published | 是 | 1→1 | 顯示 |  |  |
| ABF-382 | published | 是 | 1→1 | 顯示 |  |  |
| ABF-383 | published | 是 | 0→0 | duplicate |  |  |
| ABF-385 | published | 是 | 0→0 | duplicate |  |  |
| ABF-386 | published | 是 | 0→0 | duplicate |  |  |
| ABF-389 | published | 是 | 1→1 | 顯示 |  |  |
| ABF-390 | published | 是 | 1→1 | 顯示 |  |  |
| ABF-392 | published | 是 | 1→1 | 顯示 |  |  |
| ABF-393 | published | 是 | 1→1 | 顯示 |  |  |
| ABF-394 | published | 是 | 0→0 | duplicate |  |  |
| ABF-395 | published | 是 | 1→1 | 顯示 |  |  |
| ABF-397 | published | 是 | 1→1 | 顯示 |  |  |
| ABF-398 | published | 是 | 1→1 | 顯示 |  |  |
| ABF-399 | published | 是 | 1→1 | 顯示 |  |  |
| ABF-403 | published | 是 | 1→1 | 顯示 |  |  |
| ACHJ-089 | published | 是 | 1→1 | 顯示 |  |  |
| ACZD-250 | published | 是 | 0→0 | duplicate |  |  |
| ADN-805 | published | 是 | 1→1 | 顯示 |  |  |
| ADN-810 | published | 是 | 1→1 | 顯示 |  |  |
| ADN-813 | published | 是 | 1→1 | 顯示 |  |  |
| ADN-814 | published | 是 | 0→0 | duplicate |  |  |
| AGAV-182 | published | 是 | 1→1 | 顯示 |  |  |
| AGAV-184 | published | 是 | 0→0 | duplicate |  |  |
| ALDN-107 | published | 是 | 1→1 | 顯示 |  |  |
| ALOG-032 | published | 是 | 0→0 | duplicate | source-age-review |  |
| AMBI-214 | published | 是 | 1→1 | 顯示 |  |  |
| ANKB-046 | published | 是 | 1→1 | 顯示 |  |  |
| APAK-337 | published | 是 | 0→0 | student |  |  |
| APNS-419 | published | 是 | 0→0 | duplicate |  |  |
| APNS-423 | published | 是 | 0→0 | student |  |  |
| ATID-666 | published | 是 | 1→1 | 顯示 |  |  |
| ATID-690 | published | 是 | 1→1 | 顯示 |  |  |
| ATID-700 | published | 是 | 1→1 | 顯示 |  |  |
| ATID-707 | published | 是 | 1→1 | 顯示 |  |  |
| ATID-710 | published | 是 | 1→1 | 顯示 |  |  |
| AVK-018 | published | 是 | 1→1 | 顯示 |  |  |
| AVSA-228 | published | 是 | 1→1 | 顯示 |  |  |
| AVSA-455 | published | 是 | 1→1 | 顯示 |  |  |
| AVSA-456 | published | 是 | 0→0 | duplicate |  |  |
| AVSA-462 | published | 是 | 1→1 | 顯示 |  |  |
| AVSA-465 | published | 是 | 1→1 | 顯示 |  |  |
| AWAW-029 | published | 是 | 1→1 | 顯示 |  |  |
| AWAW-031 | published | 是 | 0→0 | duplicate |  |  |
| AWAW-034 | published | 是 | 1→1 | 顯示 |  |  |
| BABM-004 | published | 是 | 1→1 | 顯示 |  |  |
| BACJ-190 | published | 是 | 0→0 | duplicate |  |  |
| BACJ-194 | published | 是 | 1→1 | 顯示 |  |  |
| BAGR-092 | published | 是 | 1→1 | 顯示 |  |  |
| BAGR-093 | published | 是 | 1→1 | 顯示 |  |  |
| BANK-248 | published | 是 | 1→1 | 顯示 |  |  |
| BBAN-601 | published | 是 | 1→1 | 顯示 |  |  |
| BBAN-604 | published | 是 | 1→1 | 顯示 |  |  |
| BBAN-609 | published | 是 | 1→1 | 顯示 |  |  |
| BBAN-612 | published | 是 | 1→1 | 顯示 |  |  |
| BBAN-613 | published | 是 | 0→0 | preserved | control |  |
| BBAN-614 | published | 是 | 0→0 | preserved | control |  |
| BBTU-119 | published | 是 | 0→0 | duplicate |  |  |
| BIJN-290 | published | 是 | 1→1 | 顯示 |  |  |
| BLOR-309 | published | 是 | 1→1 | 顯示 |  |  |
| BOKD-322 | published | 是 | 1→1 | 顯示 |  |  |
| BONY-207 | published | 是 | 0→0 | duplicate |  |  |
| C-2989 | published | 是 | 0→0 | duplicate |  |  |
| CAWB-019 | published | 是 | 1→1 | 顯示 |  |  |
| CAWB-032 | published | 是 | 0→0 | duplicate |  |  |
| CAWB-040 | published | 是 | 1→1 | 顯示 |  |  |
| CAWB-044 | published | 是 | 0→0 | student |  |  |
| CAWB-046 | published | 是 | 1→1 | 顯示 |  |  |
| CAWB-049 | published | 是 | 1→1 | 顯示 |  |  |
| CAWB-060 | published | 是 | 0→0 | duplicate |  |  |
| CAWB-069 | published | 是 | 1→1 | 顯示 |  |  |
| CAWB-078 | published | 是 | 0→0 | duplicate |  |  |
| CC18-DEMO-001 | draft | 否 | 0→0 | duplicate |  |  |
| CEAD-276 | published | 是 | 1→1 | 顯示 |  |  |
| CEAD-763 | published | 是 | 0→0 | preserved | retained、source-age-review |  |
| CEMD-453 | published | 是 | 1→1 | 顯示 |  |  |
| CEMD-880 | published | 是 | 1→1 | 顯示 |  |  |
| CEMD-885 | published | 是 | 1→1 | 顯示 |  |  |
| CEMD-889 | published | 是 | 1→1 | 顯示 |  |  |
| CEMD-899 | published | 是 | 1→1 | 顯示 |  |  |
| CESD-686 | published | 是 | 1→1 | 顯示 |  |  |
| CJOD-484 | published | 是 | 1→1 | 顯示 |  |  |
| CJOD-543 | published | 是 | 1→1 | 顯示 |  |  |
| CJOD-547 | published | 是 | 1→1 | 顯示 |  |  |
| CJOD-548 | published | 是 | 0→0 | duplicate |  |  |
| CJOD-549 | published | 是 | 1→1 | 顯示 |  |  |
| CLOT-043 | published | 是 | 1→1 | 顯示 |  |  |
| CLOT-044 | published | 是 | 1→1 | 顯示 |  |  |
| CLUB-939 | published | 是 | 1→1 | 顯示 |  |  |
| CMJU-008 | draft | 否 | 0→0 | 顯示 |  |  |
| CMN-265 | published | 是 | 1→1 | 顯示 |  |  |
| CMV-212 | published | 是 | 1→1 | 顯示 |  |  |
| CNSTV-044 | published | 是 | 1→1 | 顯示 |  |  |
| CPZ69-015 | published | 是 | 1→1 | 顯示 |  |  |
| DAM-067 | published | 是 | 0→0 | duplicate |  |  |
| DANDYA-045 | published | 否 | 0→0 | 顯示 |  |  |
| DANDYA-050 | published | 是 | 1→1 | 顯示 |  |  |
| DASD-785 | published | 是 | 1→1 | 顯示 |  |  |
| DASD-947 | published | 是 | 1→1 | 顯示 |  |  |
| DASS-231 | published | 是 | 1→1 | 顯示 |  |  |
| DASS-553 | published | 是 | 1→1 | 顯示 |  |  |
| DASS-562 | published | 是 | 1→1 | 顯示 |  |  |
| DASS-812 | published | 是 | 1→1 | 顯示 |  |  |
| DDK-241 | published | 是 | 0→0 | preserved | control |  |
| DEAB-008 | published | 是 | 1→1 | 顯示 | source-age-review |  |
| DFDM-078 | published | 是 | 1→1 | 顯示 |  |  |
| DFE-118 | published | 是 | 0→0 | duplicate |  |  |
| DLDSS-521 | published | 是 | 1→1 | 顯示 |  |  |
| DLDSS-528 | published | 是 | 1→1 | 顯示 |  |  |
| DLDSS-529 | published | 是 | 1→1 | 顯示 |  |  |
| DLDSS-530 | published | 是 | 1→1 | 顯示 |  |  |
| DLDSS-531 | published | 是 | 1→1 | 顯示 |  |  |
| DLDSS-534 | published | 是 | 0→0 | duplicate |  |  |
| DLDSS-537 | published | 是 | 1→1 | 顯示 |  |  |
| DLDSS-538 | published | 是 | 1→1 | 顯示 |  |  |
| DLDSS-539 | published | 是 | 1→1 | 顯示 |  |  |
| DLDSS-540 | published | 是 | 1→1 | 顯示 |  |  |
| DLDSS-541 | published | 是 | 1→1 | 顯示 |  |  |
| DLDSS-545 | published | 是 | 1→1 | 顯示 |  |  |
| DLDSS-546 | published | 是 | 1→1 | 顯示 |  |  |
| DLDSS-549 | published | 是 | 1→1 | 顯示 |  |  |
| DLDSS-551 | published | 是 | 1→1 | 顯示 |  |  |
| DLDSS-552 | published | 是 | 1→1 | 顯示 |  |  |
| DLDSS-562 | published | 是 | 1→1 | 顯示 |  |  |
| DLDSS-564 | published | 是 | 1→1 | 顯示 |  |  |
| DLDSS-565 | published | 是 | 0→0 | duplicate |  |  |
| DLDSS-571 | published | 是 | 1→1 | 顯示 |  |  |
| DLDSS-572 | published | 是 | 1→1 | 顯示 |  |  |
| DLDSS-575 | published | 是 | 1→1 | 顯示 |  |  |
| DLDSS-578 | published | 是 | 1→1 | 顯示 |  |  |
| DLDSS-581 | published | 是 | 1→1 | 顯示 |  |  |
| DLDSS-583 | published | 是 | 1→1 | 顯示 |  |  |
| DLDSS-584 | published | 是 | 1→1 | 顯示 |  |  |
| DLDSS-586 | published | 是 | 1→1 | 顯示 |  |  |
| DLDSS-587 | published | 是 | 1→1 | 顯示 |  |  |
| DNJR-001 | published | 是 | 1→1 | 顯示 |  |  |
| DOJN-033 | published | 是 | 1→1 | 顯示 |  |  |
| DOKS-688 | published | 是 | 1→1 | 顯示 |  |  |
| DOKS-689 | published | 是 | 1→1 | 顯示 |  |  |
| DOKS-690 | published | 是 | 1→1 | 顯示 |  |  |
| DOKS-691 | published | 是 | 1→1 | 顯示 |  |  |
| DOKS-692 | published | 是 | 1→1 | 顯示 |  |  |
| DOKS-693 | published | 是 | 1→1 | 顯示 |  |  |
| DOKS-694 | published | 是 | 1→1 | 顯示 |  |  |
| DRPT-124 | published | 是 | 1→1 | 顯示 |  |  |
| DRPT-127 | published | 是 | 1→1 | 顯示 |  |  |
| DSJH-020 | published | 是 | 1→1 | 顯示 |  |  |
| DSJH-021 | published | 是 | 0→0 | duplicate |  |  |
| DSJH-022 | published | 是 | 1→1 | 顯示 |  |  |
| DSOD-006 | published | 是 | 1→1 | 顯示 |  |  |
| DSOD-010 | published | 是 | 0→0 | duplicate |  |  |
| DSOD-031 | published | 是 | 1→1 | 顯示 |  |  |
| DSOD-038 | published | 是 | 1→1 | 顯示 |  |  |
| DSOD-052 | published | 是 | 1→1 | 顯示 |  |  |
| DSOD-054 | published | 是 | 1→1 | 顯示 |  |  |
| DSOD-060 | published | 是 | 1→1 | 顯示 |  |  |
| DSOD-061 | published | 是 | 1→1 | 顯示 |  |  |
| DSOD-067 | published | 是 | 1→1 | 顯示 |  |  |
| DSOD-069 | published | 是 | 1→1 | 顯示 |  |  |
| DSOD-072 | published | 是 | 1→1 | 顯示 |  |  |
| DSOD-074 | published | 是 | 1→1 | 顯示 |  |  |
| DSOD-078 | published | 是 | 1→1 | 顯示 |  |  |
| DSOD-080 | published | 是 | 1→1 | 顯示 |  |  |
| DSOD-081 | published | 是 | 1→1 | 顯示 |  |  |
| DSOD-084 | published | 是 | 1→1 | 顯示 |  |  |
| DSOD-089 | published | 是 | 1→1 | 顯示 |  |  |
| DSOD-093 | published | 否 | 0→0 | 顯示 |  |  |
| DSOD-094 | published | 否 | 0→0 | 顯示 |  |  |
| DSOD-096 | published | 是 | 1→1 | 顯示 |  |  |
| DSOD-097 | published | 是 | 1→1 | 顯示 |  |  |
| DSOD-105 | published | 是 | 1→1 | 顯示 |  |  |
| DSOD-106 | published | 是 | 1→1 | 顯示 |  |  |
| DSOD-108 | published | 是 | 1→1 | 顯示 |  |  |
| DSOD-109 | published | 是 | 1→1 | 顯示 |  |  |
| DSOD-112 | published | 是 | 1→1 | 顯示 |  |  |
| DSOD-114 | published | 是 | 1→1 | 顯示 |  |  |
| DSOD-117 | published | 是 | 1→1 | 顯示 |  |  |
| DSOD-118 | published | 是 | 1→1 | 顯示 |  | kana-outside-cast |
| DSOD-119 | published | 是 | 1→1 | 顯示 |  |  |
| DSOD-125 | published | 是 | 1→1 | 顯示 |  |  |
| DSOD-136 | published | 是 | 1→1 | 顯示 |  |  |
| DVAJ-548 | published | 是 | 1→1 | 顯示 |  |  |
| DVAJ-756 | published | 是 | 1→1 | 顯示 |  |  |
| DVAJ-757 | published | 是 | 1→1 | 顯示 |  |  |
| DVAJ-759 | published | 是 | 1→1 | 顯示 |  |  |
| DVMM-442 | published | 是 | 1→1 | 顯示 |  |  |
| DVMM-443 | published | 是 | 1→1 | 顯示 |  |  |
| DVMM-444 | published | 是 | 1→1 | 顯示 |  |  |
| DVMM-445 | published | 是 | 1→1 | 顯示 |  |  |
| DVMM-453 | published | 否 | 0→0 | student | source-age-review |  |
| DVMM-457 | published | 是 | 1→1 | 顯示 |  |  |
| DVMM-461 | published | 是 | 1→1 | 顯示 |  |  |
| DVMM-464 | published | 是 | 1→1 | 顯示 |  |  |
| EBWH-360 | published | 是 | 1→1 | 顯示 |  |  |
| EBWH-366 | published | 是 | 1→1 | 顯示 |  |  |
| EBWH-373 | published | 是 | 1→1 | 顯示 |  |  |
| EBWH-384 | published | 是 | 0→0 | preserved | control |  |
| EBWH-389 | published | 是 | 1→1 | 顯示 |  |  |
| EBWH-392 | published | 是 | 1→1 | 顯示 |  |  |
| ECB-172 | published | 是 | 1→1 | 顯示 |  |  |
| EKDV-801 | published | 是 | 1→1 | 顯示 |  |  |
| EKDV-826 | published | 是 | 1→1 | 顯示 |  |  |
| EKDV-828 | published | 是 | 1→1 | 顯示 |  |  |
| EKDV-830 | published | 是 | 1→1 | 顯示 |  |  |
| EKDV-831 | published | 是 | 1→1 | 顯示 |  |  |
| EKDV-834 | published | 是 | 1→1 | 顯示 |  |  |
| EMBM-055 | published | 是 | 1→1 | 顯示 |  |  |
| ENDS-322 | published | 是 | 1→1 | 顯示 |  |  |
| ENDS-333 | published | 是 | 1→1 | 顯示 |  |  |
| EROFV-399 | published | 是 | 1→1 | 顯示 |  |  |
| EROFV-400 | published | 是 | 1→1 | 顯示 |  |  |
| EWDX-622 | published | 是 | 1→1 | 顯示 |  |  |
| EYAN-221 | published | 是 | 1→1 | 顯示 |  |  |
| FAYS-018 | published | 是 | 1→1 | 顯示 |  |  |
| FCDSS-117 | published | 是 | 1→1 | 顯示 |  |  |
| FEM-040 | published | 是 | 0→0 | duplicate |  |  |
| FERA-213 | published | 是 | 1→1 | 顯示 |  |  |
| FJIN-169 | published | 是 | 1→1 | 顯示 |  |  |
| FJIN-170 | published | 是 | 1→1 | 顯示 |  |  |
| FJIN-171 | published | 是 | 1→1 | 顯示 |  |  |
| FJIN-173 | published | 是 | 1→1 | 顯示 |  |  |
| FLAV-428 | published | 是 | 1→1 | 顯示 |  |  |
| FLAV-429 | published | 是 | 1→1 | 顯示 |  |  |
| FNEW-024 | published | 否 | 0→0 | 顯示 | source-age-review |  |
| FNEW-025 | published | 是 | 1→1 | 顯示 | source-age-review |  |
| FNS-233 | published | 是 | 0→0 | duplicate |  |  |
| FNS-243 | published | 是 | 0→0 | student |  |  |
| FNS-244 | published | 是 | 1→1 | 顯示 |  |  |
| FNS-253 | published | 是 | 1→1 | 顯示 |  |  |
| FNS-254 | published | 是 | 0→0 | preserved | control |  |
| FNS-257 | published | 是 | 1→1 | 顯示 |  |  |
| FNS-258 | published | 是 | 1→1 | 顯示 |  |  |
| FNS-261 | published | 是 | 1→1 | 顯示 |  |  |
| FNS-265 | published | 是 | 1→1 | 顯示 |  |  |
| FNS-267 | published | 是 | 1→1 | 顯示 |  |  |
| FNS-268 | published | 是 | 1→1 | 顯示 |  |  |
| FNS-269 | published | 是 | 1→1 | 顯示 |  |  |
| FNS-271 | published | 是 | 0→0 | duplicate |  |  |
| FNS-272 | published | 是 | 0→0 | duplicate |  |  |
| FNS-273 | published | 是 | 1→1 | 顯示 |  |  |
| FNS-275 | published | 是 | 1→1 | 顯示 |  |  |
| FPRE-246 | published | 是 | 1→1 | 顯示 |  |  |
| FSBK-028 | published | 否 | 0→0 | duplicate | source-age-review |  |
| FSBK-030 | published | 是 | 1→1 | 顯示 | source-age-review |  |
| FSDSS-686 | published | 是 | 1→1 | 顯示 |  |  |
| FSDSS-789 | published | 是 | 1→1 | 顯示 |  |  |
| FSFST-007 | published | 是 | 1→1 | 顯示 |  |  |
| FTHT-375 | published | 是 | 1→1 | 顯示 |  |  |
| FTHTD-225 | published | 是 | 1→1 | 顯示 |  |  |
| FTHTD-227 | published | 是 | 1→1 | 顯示 |  |  |
| FTKD-041 | published | 是 | 1→1 | 顯示 |  |  |
| FTKD-045 | published | 否 | 0→0 | 顯示 | source-age-review |  |
| FWAY-037 | published | 是 | 1→1 | 顯示 |  |  |
| FWAY-103 | published | 是 | 1→1 | 顯示 |  |  |
| FWAY-106 | published | 是 | 1→1 | 顯示 |  | same-as-ja |
| FWAY-107 | published | 是 | 1→1 | 顯示 |  |  |
| GAREA-627 | published | 是 | 1→1 | 顯示 |  |  |
| GENM-025 | published | 是 | 1→1 | 顯示 |  |  |
| GNS-163 | published | 是 | 1→1 | 顯示 |  |  |
| GOJI-110 | published | 是 | 1→1 | 顯示 |  |  |
| GOJI-111 | published | 是 | 1→1 | 顯示 |  |  |
| GS-2148 | published | 是 | 0→0 | duplicate |  |  |
| GUPP-025 | published | 是 | 1→1 | 顯示 |  |  |
| GVG-362 | published | 是 | 1→1 | 顯示 |  |  |
| GVH-878 | published | 是 | 1→1 | 顯示 |  |  |
| GVH-879 | published | 是 | 0→0 | duplicate |  |  |
| GVH-884 | published | 否 | 0→0 | 顯示 |  |  |
| GVH-885 | published | 是 | 1→1 | 顯示 |  |  |
| GVH-891 | published | 是 | 1→1 | 顯示 |  |  |
| GVH-894 | published | 是 | 1→1 | 顯示 |  |  |
| GVH-895 | published | 是 | 1→1 | 顯示 |  |  |
| HALT-093 | published | 否 | 0→0 | student | source-age-review |  |
| HAWA-385 | published | 是 | 1→1 | 顯示 |  |  |
| HAWA-386 | published | 是 | 1→1 | 顯示 |  |  |
| HBAD-742 | published | 是 | 1→1 | 顯示 |  |  |
| HEYZO-3917 | published | 是 | 1→1 | 顯示 |  |  |
| HEYZO-3939 | published | 是 | 1→1 | 顯示 |  |  |
| HEYZO-3959 | published | 是 | 1→1 | 顯示 |  |  |
| HEYZO-3964 | published | 是 | 0→0 | duplicate |  |  |
| HEYZO-3966 | published | 是 | 1→1 | 顯示 |  |  |
| HEYZO-3969 | published | 是 | 1→1 | 顯示 |  |  |
| HEYZO-3970 | published | 是 | 1→1 | 顯示 |  |  |
| HEYZO-3994 | published | 是 | 0→0 | duplicate |  |  |
| HEZ-919 | published | 是 | 1→1 | 顯示 |  |  |
| HEZ-933 | published | 是 | 1→1 | 顯示 |  |  |
| HHF-111 | published | 是 | 1→1 | 顯示 |  |  |
| HHF-113 | published | 否 | 0→0 | student | source-age-review |  |
| HHKL-168 | published | 是 | 1→1 | 顯示 |  |  |
| HJBB-248 | published | 是 | 1→1 | 顯示 |  |  |
| HJMO-739 | published | 是 | 1→1 | 顯示 |  |  |
| HMN-283 | published | 是 | 1→1 | 顯示 |  |  |
| HMN-288 | published | 是 | 1→1 | 顯示 |  |  |
| HMN-300 | published | 是 | 1→1 | 顯示 |  |  |
| HMN-506 | published | 是 | 1→1 | 顯示 |  |  |
| HMN-634 | published | 是 | 1→1 | 顯示 |  |  |
| HMN-647 | published | 是 | 1→1 | 顯示 |  |  |
| HMN-746 | published | 是 | 1→1 | 顯示 |  |  |
| HMN-777 | published | 是 | 1→1 | 顯示 |  |  |
| HMN-894 | published | 是 | 1→1 | 顯示 |  |  |
| HMN-905 | published | 是 | 1→1 | 顯示 |  |  |
| HMN-911 | published | 是 | 1→1 | 顯示 |  |  |
| HMN-913 | published | 是 | 0→0 | preserved | control |  |
| HMN-918 | published | 是 | 1→1 | 顯示 |  |  |
| HMN-931 | published | 是 | 1→1 | 顯示 |  |  |
| HND-926 | published | 是 | 1→1 | 顯示 |  |  |
| HNDS-061 | published | 是 | 1→1 | 顯示 |  |  |
| HNHU-217 | published | 是 | 0→0 | preserved | control |  |
| HNHU-221 | published | 是 | 1→1 | 顯示 |  |  |
| HNMG-002 | published | 是 | 1→1 | 顯示 |  |  |
| HNMG-003 | published | 是 | 1→1 | 顯示 |  |  |
| HNMG-009 | published | 是 | 1→1 | 顯示 |  |  |
| HODV-22112 | published | 是 | 1→1 | 顯示 |  |  |
| HODV-22120 | published | 是 | 1→1 | 顯示 |  |  |
| HOKS-235 | published | 是 | 1→1 | 顯示 |  |  |
| HONB-499 | published | 是 | 1→1 | 顯示 |  |  |
| HONB-504 | published | 是 | 1→1 | 顯示 |  |  |
| HRSM-159 | published | 是 | 0→0 | duplicate |  |  |
| HSM-090 | published | 是 | 1→1 | 顯示 |  |  |
| HSODA-132 | published | 是 | 0→0 | preserved | control |  |
| HUBLK-079 | published | 是 | 1→1 | 顯示 |  |  |
| HUBLK-081 | published | 是 | 0→0 | duplicate |  |  |
| HUNTC-540 | published | 是 | 1→1 | 顯示 |  |  |
| HUNTC-550 | published | 是 | 1→1 | 顯示 |  |  |
| HUNTC-568 | published | 是 | 1→1 | 顯示 |  |  |
| HUNTC-572 | published | 是 | 1→1 | 顯示 |  |  |
| HUNTC-592 | published | 是 | 1→1 | 顯示 |  |  |
| HUNTC-626 | published | 是 | 1→1 | 顯示 |  |  |
| HUNTC-638 | published | 是 | 1→1 | 顯示 |  |  |
| HUNTC-642 | published | 是 | 1→1 | 顯示 |  |  |
| HUNTC-650 | published | 是 | 1→1 | 顯示 |  |  |
| HUNTC-655 | published | 是 | 1→1 | 顯示 |  |  |
| HUNTC-656 | published | 是 | 0→0 | student |  |  |
| HUNTC-658 | published | 是 | 1→1 | 顯示 |  |  |
| HUNTC-659 | published | 是 | 0→0 | student |  |  |
| HUNTC-666 | published | 是 | 1→1 | 顯示 |  |  |
| HUNTC-687 | published | 是 | 1→1 | 顯示 |  |  |
| IDPC-001 | published | 是 | 1→1 | 顯示 |  |  |
| IDPC-004 | published | 否 | 0→0 | student | source-age-review |  |
| IDPC-006 | published | 是 | 1→1 | 顯示 |  |  |
| IDPC-008 | published | 是 | 1→1 | 顯示 |  |  |
| IENF-458 | published | 否 | 0→0 | student | source-age-review |  |
| IENF-459 | published | 是 | 1→1 | 顯示 |  |  |
| IENF-470 | published | 否 | 0→0 | student |  |  |
| IESP-764 | published | 是 | 1→1 | 顯示 |  |  |
| IESP-765 | published | 是 | 1→1 | 顯示 |  |  |
| INSTV-737 | published | 是 | 1→1 | 顯示 |  |  |
| INSTV-742 | published | 是 | 1→1 | 顯示 |  |  |
| IPZZ-911 | published | 是 | 1→1 | 顯示 |  |  |
| IPZZ-916 | published | 是 | 1→1 | 顯示 |  |  |
| IPZZ-917 | published | 是 | 1→1 | 顯示 |  |  |
| IPZZ-921 | published | 是 | 1→1 | 顯示 |  |  |
| IPZZ-924 | published | 否 | 0→0 | 顯示 |  |  |
| IPZZ-927 | published | 是 | 1→1 | 顯示 |  |  |
| IPZZ-941 | published | 是 | 1→1 | 顯示 |  |  |
| IPZZ-943 | published | 是 | 1→1 | 顯示 |  |  |
| IPZZ-944 | published | 是 | 1→1 | 顯示 |  |  |
| IPZZ-945 | published | 是 | 0→0 | student |  |  |
| IPZZ-960 | published | 是 | 1→1 | 顯示 |  |  |
| IPZZ-965 | published | 是 | 1→1 | 顯示 |  |  |
| IPZZ-967 | published | 是 | 1→1 | 顯示 |  |  |
| IPZZ-968 | published | 是 | 1→1 | 顯示 |  |  |
| IPZZ-970 | published | 是 | 0→0 | preserved | control |  |
| IPZZ-971 | published | 是 | 1→1 | 顯示 |  |  |
| IPZZ-978 | published | 是 | 1→1 | 顯示 |  |  |
| IPZZ-983 | published | 是 | 1→1 | 顯示 |  |  |
| IPZZ-984 | published | 是 | 1→1 | 顯示 |  |  |
| IPZZ-985 | published | 是 | 1→1 | 顯示 |  |  |
| IPZZ-986 | published | 是 | 1→1 | 顯示 |  |  |
| IPZZ-988 | published | 是 | 1→1 | 顯示 |  |  |
| IPZZ-990 | published | 是 | 1→1 | 顯示 |  |  |
| JERA-050 | published | 是 | 0→0 | preserved | control |  |
| JIMMY-009 | published | 是 | 0→0 | preserved | control |  |
| JIMMY-015 | published | 是 | 1→1 | 顯示 |  |  |
| JJDA-083 | published | 是 | 0→0 | duplicate |  |  |
| JUL-792 | published | 是 | 1→1 | 顯示 |  |  |
| JUNY-160 | published | 是 | 1→1 | 顯示 |  |  |
| JUQ-501 | published | 是 | 1→1 | 顯示 |  |  |
| JUQ-980 | published | 是 | 1→1 | 顯示 |  |  |
| JUR-554 | published | 是 | 1→1 | 顯示 |  |  |
| JUR-850 | published | 是 | 1→1 | 顯示 |  |  |
| JUR-851 | published | 是 | 1→1 | 顯示 |  |  |
| JUR-862 | published | 是 | 1→1 | 顯示 |  |  |
| JUR-865 | published | 是 | 1→1 | 顯示 |  | simplified-hint |
| JUR-866 | published | 是 | 1→1 | 顯示 |  |  |
| JUR-890 | published | 是 | 1→1 | 顯示 |  |  |
| JUR-897 | published | 是 | 1→1 | 顯示 |  |  |
| JUR-915 | published | 是 | 1→1 | 顯示 |  |  |
| JUY-845 | published | 是 | 1→1 | 顯示 |  |  |
| KIBD-355 | published | 是 | 0→0 | duplicate |  |  |
| KNMB-131 | published | 是 | 1→1 | 顯示 | source-age-review |  |
| KSBJ-445 | published | 否 | 0→0 | duplicate |  |  |
| KUSE-045 | published | 是 | 1→1 | 顯示 |  |  |
| LOCK-019 | published | 是 | 1→1 | 顯示 | source-age-review |  |
| LOL-249 | published | 是 | 0→0 | student | source-age-review |  |
| LOS-004 | published | 是 | 1→1 | 顯示 |  |  |
| MAAN-1192 | published | 是 | 1→1 | 顯示 |  |  |
| MADM-223 | published | 是 | 1→1 | 顯示 |  |  |
| MADV-643 | published | 是 | 1→1 | 顯示 |  |  |
| MADV-646 | published | 是 | 1→1 | 顯示 |  |  |
| MANX-034 | published | 是 | 0→0 | duplicate |  |  |
| MARN-006 | published | 是 | 1→1 | 顯示 |  |  |
| MARN-007 | published | 是 | 1→1 | 顯示 |  |  |
| MARR-014 | published | 是 | 1→1 | 顯示 |  |  |
| MARR-015 | published | 是 | 1→1 | 顯示 |  |  |
| MBMH-097 | published | 是 | 1→1 | 顯示 |  |  |
| MCSR-639 | published | 是 | 1→1 | 顯示 |  |  |
| MDBK-429 | published | 是 | 1→1 | 顯示 |  |  |
| MDBK-432 | published | 是 | 0→0 | student | official-minor |  |
| MFCI-001 | published | 是 | 1→1 | 顯示 |  |  |
| MFCL-035 | published | 是 | 0→0 | duplicate |  |  |
| MFCS-228 | published | 是 | 0→0 | duplicate |  |  |
| MFYD-075 | published | 是 | 1→1 | 顯示 |  |  |
| MFYD-211 | published | 是 | 1→1 | 顯示 |  |  |
| MFYD-212 | published | 是 | 1→1 | 顯示 |  |  |
| MFYD-218 | published | 是 | 1→1 | 顯示 |  |  |
| MFYD-220 | published | 是 | 1→1 | 顯示 |  |  |
| MGFX-315 | published | 是 | 1→1 | 顯示 |  |  |
| MGMQ-173 | published | 是 | 1→1 | 顯示 |  | wording-review |
| MGNL-209 | published | 是 | 1→1 | 顯示 |  |  |
| MGOLD-064 | published | 是 | 1→1 | 顯示 |  |  |
| MIAA-196 | published | 是 | 1→1 | 顯示 |  |  |
| MIAA-745 | published | 是 | 1→1 | 顯示 |  |  |
| MIAB-677 | published | 是 | 0→0 | duplicate |  |  |
| MIAB-681 | published | 是 | 1→1 | 顯示 |  |  |
| MIAB-682 | published | 是 | 1→1 | 顯示 |  |  |
| MIAE-154 | published | 是 | 1→1 | 顯示 |  |  |
| MIDA-387 | published | 是 | 1→1 | 顯示 |  |  |
| MIDA-410 | published | 是 | 1→1 | 顯示 |  |  |
| MIDA-744 | published | 是 | 0→0 | preserved | control |  |
| MIDA-771 | published | 是 | 1→1 | 顯示 |  |  |
| MIDA-776 | published | 是 | 0→0 | preserved | control |  |
| MIDA-781 | published | 否 | 0→0 | 顯示 |  |  |
| MIDA-783 | published | 是 | 1→1 | 顯示 |  |  |
| MIDA-785 | published | 是 | 1→1 | 顯示 |  |  |
| MIDA-786 | published | 是 | 1→1 | 顯示 |  |  |
| MIDA-788 | published | 是 | 1→1 | 顯示 |  |  |
| MIDA-791 | published | 是 | 1→1 | 顯示 |  |  |
| MIDA-798 | published | 是 | 1→1 | 顯示 |  |  |
| MIDA-804 | published | 是 | 1→1 | 顯示 |  |  |
| MIDA-805 | published | 是 | 1→1 | 顯示 |  |  |
| MIDA-819 | published | 是 | 0→0 | duplicate |  |  |
| MIDA-824 | published | 是 | 1→1 | 顯示 |  |  |
| MIDA-829 | published | 是 | 1→1 | 顯示 |  |  |
| MIDA-837 | published | 是 | 1→1 | 顯示 |  |  |
| MIDA-840 | published | 否 | 0→0 | 顯示 |  |  |
| MIDA-843 | published | 是 | 1→1 | 顯示 |  |  |
| MIDA-844 | published | 是 | 1→1 | 顯示 |  |  |
| MIDA-846 | published | 是 | 1→1 | 顯示 |  |  |
| MIDA-850 | published | 是 | 1→1 | 顯示 |  |  |
| MIDA-851 | published | 是 | 1→1 | 顯示 |  |  |
| MIDA-853 | published | 是 | 1→1 | 顯示 |  |  |
| MIDA-856 | published | 是 | 1→1 | 顯示 |  |  |
| MIDA-857 | published | 是 | 1→1 | 顯示 |  |  |
| MIDA-861 | published | 是 | 1→1 | 顯示 |  |  |
| MIDA-863 | published | 是 | 1→1 | 顯示 |  |  |
| MIDA-866 | published | 是 | 1→1 | 顯示 |  |  |
| MIDA-912 | published | 是 | 1→1 | 顯示 |  |  |
| MIDE-489 | published | 是 | 1→1 | 顯示 |  |  |
| MIDE-709 | published | 是 | 1→1 | 顯示 |  |  |
| MIDE-850 | published | 是 | 1→1 | 顯示 |  |  |
| MIDE-974 | published | 是 | 1→1 | 顯示 |  |  |
| MIDV-006 | published | 是 | 1→1 | 顯示 |  |  |
| MIDV-010 | published | 是 | 1→1 | 顯示 |  |  |
| MIDV-099 | published | 是 | 1→1 | 顯示 |  |  |
| MIDV-231 | published | 是 | 1→1 | 顯示 |  |  |
| MIDV-232 | published | 是 | 1→1 | 顯示 |  |  |
| MIDV-547 | published | 是 | 1→1 | 顯示 |  |  |
| MIDV-553 | published | 是 | 1→1 | 顯示 |  |  |
| MIFD-735 | published | 是 | 1→1 | 顯示 |  |  |
| MIH-002 | published | 是 | 1→1 | 顯示 |  |  |
| MIH-012 | published | 是 | 1→1 | 顯示 | source-age-review |  |
| MIKR-055 | published | 是 | 1→1 | 顯示 |  |  |
| MIKR-121 | published | 是 | 1→1 | 顯示 |  |  |
| MIKR-123 | published | 是 | 1→1 | 顯示 |  |  |
| MIKR-124 | published | 是 | 1→1 | 顯示 |  |  |
| MIKR-127 | published | 是 | 1→1 | 顯示 |  |  |
| MIKR-129 | published | 是 | 1→1 | 顯示 |  |  |
| MIKR-130 | published | 是 | 1→1 | 顯示 |  |  |
| MIKR-134 | published | 是 | 1→1 | 顯示 |  |  |
| MIKR-135 | published | 是 | 1→1 | 顯示 |  |  |
| MILK-306 | published | 是 | 1→1 | 顯示 |  |  |
| MILK-308 | published | 是 | 0→0 | duplicate |  |  |
| MIMK-267 | published | 是 | 1→1 | 顯示 |  |  |
| MIMK-291 | published | 是 | 0→0 | preserved | control |  |
| MIMK-294 | published | 是 | 1→1 | 顯示 |  |  |
| MIMK-295 | published | 是 | 1→1 | 顯示 |  |  |
| MIRD-287 | published | 是 | 1→1 | 顯示 |  |  |
| MISM-456 | published | 是 | 0→0 | duplicate |  |  |
| MISM-459 | published | 是 | 1→1 | 顯示 |  |  |
| MISM-463 | published | 是 | 1→1 | 顯示 |  |  |
| MKMP-751 | published | 是 | 0→0 | duplicate |  |  |
| MKMP-756 | published | 否 | 0→0 | 顯示 |  |  |
| MKMP-758 | published | 是 | 0→0 | duplicate |  |  |
| MKMP-763 | published | 是 | 1→1 | 顯示 |  |  |
| MKMP-768 | published | 是 | 1→1 | 顯示 |  |  |
| MKMP-770 | published | 是 | 1→1 | 顯示 |  |  |
| MKON-069 | published | 是 | 1→1 | 顯示 |  |  |
| MKON-148 | published | 是 | 1→1 | 顯示 |  |  |
| MKON-149 | published | 是 | 0→0 | duplicate |  |  |
| MMPB-144 | published | 是 | 1→1 | 顯示 |  | kana-outside-cast |
| MMPV-005 | published | 是 | 1→1 | 顯示 |  |  |
| MNGS-070 | published | 是 | 1→1 | 顯示 |  |  |
| MNGS-077 | published | 是 | 1→1 | 顯示 |  |  |
| MNGS-079 | published | 是 | 1→1 | 顯示 |  |  |
| MNGS-082 | published | 是 | 1→1 | 顯示 |  |  |
| MNGS-087 | published | 是 | 1→1 | 顯示 |  |  |
| MNGS-089 | published | 是 | 1→1 | 顯示 |  |  |
| MOPP-128 | published | 是 | 1→1 | 顯示 |  |  |
| MREC-013 | published | 是 | 1→1 | 顯示 |  |  |
| MRSS-192 | published | 是 | 1→1 | 顯示 |  |  |
| MSAJ-022 | published | 是 | 1→1 | 顯示 |  |  |
| MUDR-390 | published | 是 | 1→1 | 顯示 |  |  |
| MUDR-397 | published | 是 | 1→1 | 顯示 |  |  |
| MUDR-406 | published | 是 | 1→1 | 顯示 |  |  |
| MUDR-409 | published | 是 | 1→1 | 顯示 |  |  |
| MUDR-410 | published | 是 | 0→0 | student | source-age-review |  |
| MUFR-013 | published | 是 | 1→1 | 顯示 |  |  |
| MUKA-011 | published | 是 | 1→1 | 顯示 |  |  |
| MUKC-132 | published | 是 | 1→1 | 顯示 |  |  |
| MUKD-585 | published | 否 | 0→0 | duplicate |  |  |
| MUKD-586 | published | 是 | 1→1 | 顯示 |  |  |
| MUKD-589 | published | 是 | 1→1 | 顯示 |  | simplified-hint |
| MUKD-590 | published | 是 | 0→0 | student |  |  |
| MUKD-595 | published | 否 | 0→0 | 顯示 |  |  |
| MURIKURI-015 | published | 否 | 0→0 | student | source-age-review |  |
| MVG-171 | published | 是 | 1→1 | 顯示 |  |  |
| MVG-172 | published | 是 | 1→1 | 顯示 |  |  |
| MVG-174 | published | 是 | 0→0 | student |  |  |
| MVG-177 | published | 是 | 1→1 | 顯示 |  |  |
| MVSD-526 | published | 是 | 1→1 | 顯示 |  |  |
| MVSD-575 | published | 是 | 1→1 | 顯示 |  |  |
| MVSD-618 | published | 是 | 1→1 | 顯示 |  |  |
| MVSD-700 | published | 是 | 1→1 | 顯示 |  |  |
| MVSD-706 | published | 是 | 1→1 | 顯示 |  |  |
| MVSD-708 | published | 是 | 1→1 | 顯示 |  |  |
| MVSD-709 | published | 是 | 1→1 | 顯示 |  |  |
| MVSH-006 | published | 是 | 1→1 | 顯示 |  |  |
| MXGS-1445 | published | 是 | 1→1 | 顯示 |  |  |
| MXGS-1446 | published | 是 | 1→1 | 顯示 |  |  |
| MXGS-1447 | published | 是 | 1→1 | 顯示 |  |  |
| MXGS-1449 | published | 是 | 1→1 | 顯示 |  |  |
| MXGS-1451 | published | 是 | 1→1 | 顯示 |  |  |
| MXGS-1452 | published | 是 | 1→1 | 顯示 |  |  |
| MXGS-1453 | published | 是 | 1→1 | 顯示 |  |  |
| MYBA-053 | published | 是 | 1→1 | 顯示 |  |  |
| NACT-176 | published | 是 | 1→1 | 顯示 |  |  |
| NACT-182 | published | 是 | 1→1 | 顯示 |  | wording-review |
| NACT-184 | published | 是 | 1→1 | 顯示 |  |  |
| NACT-185 | published | 是 | 0→0 | duplicate |  |  |
| NACT-186 | published | 是 | 1→1 | 顯示 |  |  |
| NACT-187 | published | 是 | 1→1 | 顯示 |  |  |
| NACT-188 | published | 否 | 0→0 | 顯示 |  |  |
| NACT-198 | published | 是 | 1→1 | 顯示 |  |  |
| NACT-200 | published | 是 | 1→1 | 顯示 |  |  |
| NACT-201 | published | 是 | 1→1 | 顯示 |  |  |
| NACT-202 | published | 是 | 1→1 | 顯示 |  | kana-outside-cast |
| NACT-205 | published | 是 | 1→1 | 顯示 |  |  |
| NACT-208 | published | 是 | 1→1 | 顯示 |  |  |
| NAMH-074 | published | 是 | 1→1 | 顯示 |  |  |
| NEO-856 | published | 是 | 1→1 | 顯示 |  |  |
| NEO-953 | published | 是 | 1→1 | 顯示 |  |  |
| NEO-954 | published | 是 | 1→1 | 顯示 |  |  |
| NGOD-241 | published | 是 | 1→1 | 顯示 |  |  |
| NGOD-355 | published | 是 | 1→1 | 顯示 |  |  |
| NGOD-358 | published | 是 | 1→1 | 顯示 |  |  |
| NGOD-359 | published | 是 | 1→1 | 顯示 |  |  |
| NGOD-361 | published | 是 | 1→1 | 顯示 |  |  |
| NGOD-362 | published | 是 | 1→1 | 顯示 |  |  |
| NGOD-365 | published | 是 | 1→1 | 顯示 |  |  |
| NGOD-366 | published | 是 | 1→1 | 顯示 |  |  |
| NGOD-370 | published | 是 | 1→1 | 顯示 |  |  |
| NHDTC-234 | published | 是 | 1→1 | 顯示 |  |  |
| NHDTC-243 | published | 是 | 1→1 | 顯示 |  |  |
| NHDTC-245 | published | 是 | 0→0 | preserved | control |  |
| NHDTC-247 | published | 是 | 0→0 | duplicate |  |  |
| NHDTC-249 | published | 是 | 1→1 | 顯示 |  |  |
| NHDTC-252 | published | 是 | 1→1 | 顯示 |  |  |
| NHDTC-253 | published | 是 | 1→1 | 顯示 |  |  |
| NHDTC-254 | published | 否 | 0→0 | student | source-age-review |  |
| NHDTC-256 | published | 是 | 1→1 | 顯示 |  |  |
| NHDTC-258 | published | 否 | 0→0 | 顯示 | source-age-review |  |
| NHDTC-261 | published | 是 | 1→1 | 顯示 |  |  |
| NHDTC-266 | published | 是 | 1→1 | 顯示 |  |  |
| NHDTC-269 | published | 是 | 1→1 | 顯示 |  |  |
| NINE-125 | published | 是 | 1→1 | 顯示 |  |  |
| NINE-126 | published | 是 | 1→1 | 顯示 |  |  |
| NINE-127 | published | 是 | 1→1 | 顯示 |  |  |
| NLD-034 | published | 是 | 1→1 | 顯示 |  |  |
| NMSL-047 | published | 是 | 0→0 | duplicate |  |  |
| NNOD-002 | published | 是 | 1→1 | 顯示 |  |  |
| NOSKN-104 | published | 是 | 1→1 | 顯示 |  |  |
| NPJS-285 | published | 是 | 0→0 | duplicate |  |  |
| NSFS-513 | published | 是 | 0→0 | duplicate |  | simplified-hint |
| NSFS-514 | published | 是 | 1→1 | 顯示 |  |  |
| NSODN-023 | published | 是 | 0→0 | duplicate |  |  |
| NSODN-025 | published | 是 | 1→1 | 顯示 |  |  |
| NSODN-028 | published | 是 | 1→1 | 顯示 |  |  |
| NVH-090 | published | 是 | 1→1 | 顯示 |  |  |
| NVH-091 | published | 是 | 1→1 | 顯示 |  | simplified-hint |
| OAE-315 | published | 是 | 0→0 | preserved | control |  |
| OAE-324 | published | 是 | 1→1 | 顯示 |  |  |
| OFTR-015 | published | 是 | 1→1 | 顯示 |  |  |
| OFTR-016 | published | 是 | 1→1 | 顯示 |  |  |
| OFTR-018 | published | 是 | 1→1 | 顯示 |  |  |
| OFTR-019 | published | 是 | 1→1 | 顯示 |  |  |
| OFTR-020 | published | 是 | 1→1 | 顯示 |  |  |
| ORECS-678 | published | 是 | 0→0 | duplicate |  |  |
| ORECS-704 | published | 是 | 1→1 | 顯示 |  |  |
| ORECS-711 | published | 是 | 1→1 | 顯示 |  |  |
| ORECS-725 | published | 是 | 0→0 | preserved | retained |  |
| ORECS-748 | published | 是 | 1→1 | 顯示 |  |  |
| ORECZ-666 | published | 是 | 0→0 | duplicate |  |  |
| ORECZ-670 | published | 是 | 0→0 | duplicate |  |  |
| ORECZ-691 | published | 是 | 1→1 | 顯示 |  |  |
| ORECZ-722 | published | 是 | 0→0 | duplicate |  |  |
| ORECZ-724 | published | 是 | 0→0 | duplicate |  |  |
| ORECZ-741 | published | 是 | 1→1 | 顯示 |  | same-as-ja |
| OREMO-606 | published | 是 | 1→1 | 顯示 |  |  |
| OREMO-607 | published | 是 | 0→0 | duplicate |  |  |
| OREMO-618 | published | 是 | 1→1 | 顯示 |  |  |
| OREMO-621 | published | 是 | 1→1 | 顯示 |  |  |
| OREMO-631 | published | 是 | 1→1 | 顯示 |  |  |
| OREMO-642 | published | 是 | 1→1 | 顯示 |  |  |
| OREMO-648 | published | 是 | 1→1 | 顯示 |  |  |
| OTIM-707 | published | 是 | 1→1 | 顯示 |  |  |
| OTIN-030 | published | 是 | 1→1 | 顯示 |  |  |
| PAKO-108 | published | 是 | 0→0 | duplicate |  |  |
| PAKO-110 | published | 是 | 0→0 | duplicate |  |  |
| PBD-530 | published | 是 | 1→1 | 顯示 |  |  |
| PDVIJ-002 | published | 是 | 1→1 | 顯示 |  |  |
| PETS-072 | published | 是 | 1→1 | 顯示 |  |  |
| PIYO-238 | published | 是 | 1→1 | 顯示 |  |  |
| PIYO-240 | published | 否 | 0→0 | 顯示 | source-age-review |  |
| PKPD-434 | published | 是 | 1→1 | 顯示 |  |  |
| PPPE-292 | published | 是 | 1→1 | 顯示 |  |  |
| PPPE-440 | published | 是 | 1→1 | 顯示 |  |  |
| PPPE-442 | published | 是 | 1→1 | 顯示 |  |  |
| PPPE-447 | published | 是 | 1→1 | 顯示 |  |  |
| PPPE-449 | published | 是 | 1→1 | 顯示 |  |  |
| PPPE-451 | published | 是 | 1→1 | 顯示 |  |  |
| PPPE-453 | published | 是 | 1→1 | 顯示 |  |  |
| PPPE-454 | published | 是 | 1→1 | 顯示 |  |  |
| PPPE-455 | published | 是 | 1→1 | 顯示 |  |  |
| PPPE-456 | published | 是 | 1→1 | 顯示 |  |  |
| PPPE-457 | published | 是 | 1→1 | 顯示 |  |  |
| PPPE-458 | published | 是 | 1→1 | 顯示 |  |  |
| PPPE-459 | published | 是 | 1→1 | 顯示 |  |  |
| PPPE-460 | published | 是 | 1→1 | 顯示 |  |  |
| PPV-4963928 | published | 是 | 1→1 | 顯示 |  |  |
| PPV-4975046 | published | 是 | 1→1 | 顯示 |  |  |
| PPV-4976260 | published | 是 | 1→1 | 顯示 |  |  |
| PPV-4977177 | published | 是 | 1→1 | 顯示 |  |  |
| PPV-4977601 | published | 是 | 0→0 | preserved | control |  |
| PPV-4992189 | published | 是 | 1→1 | 顯示 |  |  |
| PRED-362 | published | 是 | 1→1 | 顯示 |  |  |
| PRED-445 | published | 是 | 1→1 | 顯示 |  |  |
| PRED-541 | published | 是 | 1→1 | 顯示 |  |  |
| PRED-721 | published | 是 | 1→1 | 顯示 |  |  |
| PRED-825 | published | 是 | 1→1 | 顯示 |  |  |
| PRED-888 | published | 是 | 1→1 | 顯示 |  |  |
| PRED-890 | published | 是 | 1→1 | 顯示 |  |  |
| PRED-894 | published | 是 | 1→1 | 顯示 |  |  |
| PRED-896 | published | 是 | 1→1 | 顯示 |  |  |
| PRED-898 | published | 是 | 1→1 | 顯示 |  |  |
| PRED-899 | published | 是 | 1→1 | 顯示 |  |  |
| PRED-900 | published | 是 | 1→1 | 顯示 |  |  |
| PRED-902 | published | 是 | 1→1 | 顯示 | source-age-review |  |
| PRED-904 | published | 是 | 1→1 | 顯示 |  |  |
| PRED-906 | published | 是 | 1→1 | 顯示 |  |  |
| PRED-907 | published | 是 | 1→1 | 顯示 |  |  |
| PRED-908 | published | 是 | 1→1 | 顯示 |  |  |
| PRED-909 | published | 是 | 1→1 | 顯示 |  |  |
| PRIAN-054 | published | 是 | 1→1 | 顯示 |  | same-as-ja |
| PRIAN-055 | published | 是 | 1→1 | 顯示 |  |  |
| PRIAN-058 | published | 是 | 1→1 | 顯示 |  |  |
| PRWF-016 | published | 是 | 0→0 | preserved | control |  |
| PS-134 | published | 是 | 1→1 | 顯示 |  |  |
| PTS-555 | published | 是 | 0→0 | duplicate |  |  |
| PWIFE-1185 | published | 是 | 1→1 | 顯示 |  |  |
| PYM-577 | published | 是 | 0→0 | preserved | control |  |
| QBD-104 | published | 是 | 1→1 | 顯示 |  |  |
| QRDA-216 | published | 是 | 1→1 | 顯示 |  |  |
| REBD-1062 | published | 是 | 0→0 | duplicate |  |  |
| REBD-1063 | published | 是 | 0→0 | duplicate |  |  |
| REBD-1065 | published | 是 | 1→1 | 顯示 |  |  |
| REBD-1069 | published | 是 | 1→1 | 顯示 |  |  |
| REBD-1076 | published | 是 | 1→1 | 顯示 |  |  |
| REBD-1077 | published | 是 | 0→0 | duplicate |  |  |
| REBD-1081 | published | 是 | 1→1 | 顯示 |  |  |
| REBD-1082 | published | 是 | 0→0 | duplicate |  |  |
| REBD-1085 | published | 是 | 1→1 | 顯示 |  |  |
| REBD-930 | published | 是 | 1→1 | 顯示 |  |  |
| RGAV-005 | published | 是 | 1→1 | 顯示 |  |  |
| RKI-750 | published | 是 | 1→1 | 顯示 |  |  |
| RKI-770 | published | 是 | 1→1 | 顯示 |  |  |
| RLMP-013 | published | 是 | 1→1 | 顯示 |  |  |
| RLMP-028 | published | 是 | 1→1 | 顯示 |  |  |
| RLMP-030 | published | 是 | 1→1 | 顯示 |  |  |
| ROE-522 | published | 是 | 1→1 | 顯示 |  |  |
| ROE-541 | published | 是 | 1→1 | 顯示 |  |  |
| ROE-574 | published | 是 | 1→1 | 顯示 |  |  |
| ROYD-348 | published | 是 | 1→1 | 顯示 |  |  |
| ROYD-349 | published | 是 | 1→1 | 顯示 |  |  |
| ROYD-350 | published | 是 | 1→1 | 顯示 |  |  |
| ROYD-353 | published | 是 | 1→1 | 顯示 |  |  |
| ROYD-357 | published | 是 | 1→1 | 顯示 |  |  |
| ROYD-359 | published | 是 | 1→1 | 顯示 |  |  |
| ROYD-361 | published | 是 | 1→1 | 顯示 |  |  |
| ROYD-362 | published | 是 | 1→1 | 顯示 |  |  |
| ROYD-363 | published | 是 | 1→1 | 顯示 |  |  |
| ROYD-368 | published | 是 | 1→1 | 顯示 |  |  |
| ROYD-370 | published | 是 | 1→1 | 顯示 |  |  |
| ROYD-371 | published | 是 | 1→1 | 顯示 |  |  |
| ROYD-377 | published | 是 | 1→1 | 顯示 |  |  |
| ROYD-380 | published | 是 | 1→1 | 顯示 |  |  |
| RT-039 | published | 是 | 0→0 | duplicate |  |  |
| RT-042 | published | 是 | 0→0 | duplicate |  |  |
| SAME-230 | published | 是 | 1→1 | 顯示 |  |  |
| SAME-244 | published | 是 | 1→1 | 顯示 |  |  |
| SCMF-004 | published | 是 | 1→1 | 顯示 |  |  |
| SCOH-270 | published | 是 | 1→1 | 顯示 |  |  |
| SCOP-932 | published | 是 | 1→1 | 顯示 |  |  |
| SCUTE-1580 | published | 是 | 1→1 | 顯示 |  |  |
| SDAB-054 | published | 是 | 1→1 | 顯示 |  |  |
| SDAB-108 | published | 是 | 1→1 | 顯示 |  |  |
| SDAB-358 | published | 是 | 1→1 | 顯示 |  |  |
| SDAB-359 | published | 是 | 1→1 | 顯示 |  |  |
| SDAM-179 | published | 是 | 1→1 | 顯示 |  |  |
| SDAM-181 | published | 是 | 1→1 | 顯示 |  |  |
| SDAM-183 | published | 是 | 0→0 | duplicate |  |  |
| SDAM-186 | published | 是 | 1→1 | 顯示 |  |  |
| SDDE-770 | published | 是 | 1→1 | 顯示 |  |  |
| SDDE-771 | published | 是 | 1→1 | 顯示 |  |  |
| SDDE-772 | published | 是 | 1→1 | 顯示 |  |  |
| SDDE-773 | published | 是 | 1→1 | 顯示 |  |  |
| SDJS-382 | published | 是 | 1→1 | 顯示 |  |  |
| SDJS-386 | published | 是 | 0→0 | duplicate |  |  |
| SDJS-390 | published | 是 | 1→1 | 顯示 |  |  |
| SDMF-054 | published | 是 | 1→1 | 顯示 |  |  |
| SDMM-238 | published | 是 | 1→1 | 顯示 |  |  |
| SDMM-239 | published | 否 | 0→0 | student | source-age-review |  |
| SDMM-242 | published | 是 | 1→1 | 顯示 |  |  |
| SDNM-560 | published | 是 | 1→1 | 顯示 |  |  |
| SDNM-565 | published | 是 | 1→1 | 顯示 |  |  |
| SHF-007 | published | 是 | 1→1 | 顯示 |  |  |
| SIMH-010 | published | 是 | 0→0 | duplicate |  |  |
| SIRO-5722 | published | 是 | 1→1 | 顯示 |  |  |
| SIRO-5734 | published | 是 | 0→0 | duplicate |  |  |
| SIRO-5749 | published | 是 | 0→0 | duplicate |  |  |
| SIRO-5758 | published | 是 | 1→1 | 顯示 |  |  |
| SIRO-5780 | published | 是 | 0→0 | duplicate |  |  |
| SKEJ-100 | published | 是 | 1→1 | 顯示 |  |  |
| SKMJ-786 | published | 是 | 1→1 | 顯示 |  |  |
| SKMJ-788 | published | 是 | 1→1 | 顯示 |  |  |
| SKMJ-806 | published | 是 | 1→1 | 顯示 |  |  |
| SKMJ-807 | published | 是 | 1→1 | 顯示 |  |  |
| SKMJ-809 | published | 是 | 1→1 | 顯示 |  |  |
| SKMN-014 | published | 是 | 1→1 | 顯示 |  |  |
| SKTH-007 | published | 是 | 1→1 | 顯示 |  |  |
| SKTH-009 | published | 是 | 1→1 | 顯示 |  |  |
| SKTH-010 | published | 是 | 1→1 | 顯示 |  |  |
| SMOK-048 | published | 是 | 1→1 | 顯示 |  |  |
| SMRA-005 | published | 是 | 1→1 | 顯示 |  |  |
| SNIS-786 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-290 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-313 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-330 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-333 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-336 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-337 | published | 是 | 0→0 | duplicate |  |  |
| SNOS-339 | published | 是 | 1→1 | 顯示 | source-age-review |  |
| SNOS-342 | published | 是 | 0→0 | duplicate |  |  |
| SNOS-344 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-345 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-347 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-349 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-358 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-360 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-363 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-364 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-366 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-367 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-369 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-371 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-372 | published | 否 | 0→0 | 顯示 |  |  |
| SNOS-374 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-375 | published | 是 | 0→0 | duplicate |  |  |
| SNOS-377 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-380 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-386 | published | 是 | 0→0 | preserved | control |  |
| SNOS-387 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-388 | published | 否 | 0→0 | student |  |  |
| SNOS-392 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-393 | published | 是 | 0→0 | duplicate |  |  |
| SNOS-396 | published | 是 | 0→0 | duplicate |  |  |
| SNOS-397 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-398 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-399 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-400 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-401 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-403 | published | 否 | 0→0 | 顯示 |  |  |
| SNOS-404 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-405 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-407 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-409 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-410 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-411 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-415 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-416 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-419 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-420 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-422 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-425 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-426 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-429 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-431 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-434 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-442 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-444 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-447 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-452 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-455 | published | 是 | 0→0 | preserved | control |  |
| SNOS-461 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-470 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-473 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-475 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-476 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-483 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-484 | published | 是 | 1→1 | 顯示 |  |  |
| SNOS-511 | published | 是 | 1→1 | 顯示 |  |  |
| SODAH-006 | published | 是 | 1→1 | 顯示 |  |  |
| SODAH-012 | published | 是 | 1→1 | 顯示 |  |  |
| SONE-004 | published | 是 | 1→1 | 顯示 |  |  |
| SORA-654 | published | 是 | 1→1 | 顯示 |  |  |
| SORA-657 | published | 是 | 1→1 | 顯示 |  |  |
| SPONE-001 | published | 是 | 1→1 | 顯示 |  |  |
| SPSF-55 | published | 是 | 1→1 | 顯示 |  |  |
| SPSF-63 | published | 是 | 1→1 | 顯示 |  |  |
| SPSF-71 | published | 是 | 1→1 | 顯示 |  |  |
| SQTE-716 | published | 是 | 0→0 | duplicate |  |  |
| SQTE-717 | published | 是 | 0→0 | duplicate |  |  |
| SQTE-718 | published | 是 | 1→1 | 顯示 |  |  |
| SQTE-719 | published | 是 | 0→0 | duplicate |  |  |
| SQTE-738 | published | 是 | 1→1 | 顯示 |  |  |
| SSIS-270 | published | 是 | 1→1 | 顯示 |  |  |
| SSIS-541 | published | 是 | 1→1 | 顯示 |  |  |
| SSIS-795 | published | 是 | 1→1 | 顯示 |  |  |
| SSIS-834 | published | 是 | 1→1 | 顯示 |  |  |
| SSNI-356 | published | 是 | 1→1 | 顯示 |  |  |
| START-601 | published | 是 | 1→1 | 顯示 |  |  |
| START-602 | published | 是 | 1→1 | 顯示 |  |  |
| START-617 | published | 是 | 1→1 | 顯示 |  |  |
| START-621 | published | 是 | 1→1 | 顯示 |  |  |
| START-625 | published | 是 | 1→1 | 顯示 |  |  |
| START-628 | published | 是 | 1→1 | 顯示 |  |  |
| START-632 | published | 是 | 1→1 | 顯示 |  |  |
| START-633 | published | 是 | 0→0 | preserved | control |  |
| START-649 | published | 是 | 1→1 | 顯示 |  |  |
| START-650 | published | 是 | 1→1 | 顯示 |  |  |
| START-656 | published | 是 | 0→0 | duplicate |  |  |
| START-657 | published | 是 | 0→0 | duplicate |  |  |
| START-658 | published | 是 | 1→1 | 顯示 |  |  |
| START-659 | published | 是 | 1→1 | 顯示 |  |  |
| START-660 | published | 是 | 0→0 | duplicate |  |  |
| START-663 | published | 是 | 1→1 | 顯示 |  |  |
| START-665 | published | 是 | 1→1 | 顯示 |  |  |
| START-666 | published | 是 | 0→0 | preserved | control |  |
| STCV-610 | published | 是 | 1→1 | 顯示 |  |  |
| STCVS-059 | published | 是 | 1→1 | 顯示 |  |  |
| STSK-246 | published | 是 | 1→1 | 顯示 |  |  |
| STSK-251 | published | 是 | 1→1 | 顯示 |  |  |
| STVF-115 | published | 是 | 0→0 | duplicate |  |  |
| SUJI-318 | published | 是 | 1→1 | 顯示 |  |  |
| SUJI-319 | published | 否 | 0→0 | 顯示 |  |  |
| SUJI-324 | published | 是 | 1→1 | 顯示 |  |  |
| SUJI-325 | published | 是 | 1→1 | 顯示 |  | same-as-ja、kana-outside-cast、wording-review |
| SVVRT-087 | published | 是 | 1→1 | 顯示 |  |  |
| SW-1065 | published | 是 | 1→1 | 顯示 |  |  |
| SW-1066 | published | 是 | 1→1 | 顯示 |  |  |
| SY-228 | published | 是 | 0→0 | duplicate |  |  |
| T-3800071 | published | 是 | 0→0 | preserved | control |  |
| T-3800073 | published | 是 | 1→1 | 顯示 |  |  |
| T-3800075 | published | 是 | 1→1 | 顯示 |  |  |
| TANF-046 | published | 是 | 1→1 | 顯示 |  |  |
| TEK-067 | published | 是 | 1→1 | 顯示 |  |  |
| TEND-039 | published | 否 | 0→0 | 顯示 |  |  |
| TEND-040 | published | 是 | 0→0 | duplicate |  |  |
| TENN-052 | published | 是 | 0→0 | duplicate | source-age-review |  |
| TENN-054 | published | 是 | 1→1 | 顯示 | source-age-review |  |
| TGBS-003 | published | 是 | 0→0 | duplicate |  |  |
| THPA-16 | published | 是 | 1→1 | 顯示 |  |  |
| TIKB-098 | published | 是 | 1→1 | 顯示 |  |  |
| TIKB-226 | published | 是 | 1→1 | 顯示 |  |  |
| TKG-003 | published | 是 | 0→0 | preserved | retained |  |
| TKG-004 | published | 是 | 0→0 | preserved | retained |  |
| TKG-005 | published | 是 | 1→1 | 顯示 |  |  |
| TLDC-064 | published | 是 | 1→1 | 顯示 |  |  |
| TNOZ-050 | published | 是 | 1→1 | 顯示 |  |  |
| TOTK-025 | published | 是 | 1→1 | 顯示 |  |  |
| TPIN-102 | published | 是 | 1→1 | 顯示 |  |  |
| TPIN-103 | published | 是 | 1→1 | 顯示 |  |  |
| TPNS-037 | published | 是 | 0→0 | preserved | control |  |
| TSDS-43126 | published | 是 | 1→1 | 顯示 |  |  |
| UMAN-012 | published | 是 | 1→1 | 顯示 |  |  |
| UMAN-013 | published | 是 | 0→0 | duplicate |  |  |
| UMAN-016 | published | 是 | 1→1 | 顯示 |  |  |
| UMAN-017 | published | 是 | 0→0 | preserved | control |  |
| UMD-1017 | published | 是 | 0→0 | duplicate |  |  |
| UMD-1019 | published | 是 | 0→0 | duplicate |  |  |
| URKK-124 | published | 是 | 0→0 | duplicate |  |  |
| URMT-009 | published | 是 | 1→1 | 顯示 |  |  |
| USAG-100 | published | 是 | 0→0 | duplicate |  |  |
| USBA-092 | published | 是 | 1→1 | 顯示 |  |  |
| VEC-559 | published | 是 | 1→1 | 顯示 |  |  |
| VENX-098 | published | 是 | 1→1 | 顯示 |  |  |
| VENX-238 | published | 是 | 1→1 | 顯示 |  |  |
| WA-593 | published | 是 | 0→0 | duplicate |  |  |
| WA-597 | published | 是 | 1→1 | 顯示 |  |  |
| WAAA-691 | published | 是 | 1→1 | 顯示 |  |  |
| WAAA-694 | published | 是 | 0→0 | preserved | control |  |
| WAAA-696 | published | 是 | 1→1 | 顯示 |  |  |
| WAAA-699 | published | 是 | 0→0 | preserved | retained、source-age-review |  |
| WAAA-701 | published | 是 | 0→0 | preserved | control |  |
| WAAA-704 | published | 是 | 1→1 | 顯示 |  |  |
| WAAA-705 | published | 是 | 0→0 | duplicate |  |  |
| WAAA-706 | published | 是 | 0→0 | preserved | control |  |
| XMOM-51 | published | 是 | 1→1 | 顯示 |  |  |
| XVSR-430 | published | 是 | 1→1 | 顯示 |  |  |
| XVSR-906 | published | 是 | 0→0 | duplicate |  |  |
| XVSR-909 | published | 是 | 1→1 | 顯示 |  |  |
| YAKO-099 | published | 否 | 0→0 | student |  |  |
| YAKO-101 | published | 是 | 1→1 | 顯示 |  |  |
| YJNS-001 | published | 否 | 0→0 | duplicate |  |  |
| YMDD-515 | published | 是 | 1→1 | 顯示 |  |  |
| YMTK-146 | published | 是 | 1→1 | 顯示 |  |  |
| YMTK-148 | published | 是 | 0→0 | duplicate |  |  |
| YST-360 | published | 是 | 0→0 | preserved | control | kana-outside-cast |
| YUJ-074 | published | 是 | 1→1 | 顯示 |  |  |
| YUJ-075 | published | 是 | 1→1 | 顯示 |  |  |
| ZMAR-171 | published | 是 | 1→1 | 顯示 |  |  |
| ZOOO-311 | published | 是 | 1→1 | 顯示 |  |  |
| ZRK-005 | published | 是 | 1→1 | 顯示 |  |  |

## 再現與驗收

`node scripts/data/audit-zh-titles.mjs --write` 產生本檔及 JSON；`--check` 檢查結果一致、修改未觸及保留／待審作品、H1 投影未變、已建置中文片名行符合資料。需先完成 build，並在資料變更前後各建置比對凍結欄位。亦應逐項核對實際渲染資料。
