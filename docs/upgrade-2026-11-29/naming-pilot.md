# 命名規格 v1.0 試驗組（naming pilot）

- 建立：2026-11-29（台灣時間 UTC+8）
- 規格：`docs/naming-spec-v1.md`
- GSC 基準：`data/gsc-baselines/jav-com-tw-2026-11-29.json`
- 狀態：**名單已定，尚未套用**。套用由 Codex 另開 PR，只改名稱層，正文不動。名稱層包括：title、H1、名稱區、名稱年表、首屏第一句、meta、JSON-LD。

## 抽樣規則

固定種子 `20261129`；抽樣腳本位於 `/workspace/cc18-research/pilot/select2.py`，不在本 repo。

**排除條件**：
- `docs/upgrade-2026-11-29/README.md` 的 30 篇對照組；
- 這 30 篇連到的所有人物，以及這些人物的作品；
- 排除清單 32 篇；
- 試改 3 篇（DVMM-457、PPPE-453、SDDE-773）和 HUNTC-659；
- 優先改 8 篇；
- 有曝光、今天就改的 6 篇；
- 關鍵字試驗 B 組（FNS-233、DVMM-457、XVSR-906）。

**作品組**：
- 只從基準期沒有曝光的已發布頁抽。
- 先排除女優組 40 人參與的作品，讓作品組和女優組在人物上不重疊。
- 依（多人或單人、稿件格式、發布日、正文字數）排序後兩兩配對，配對內隨機分到實驗或對照：多人 6 對、單人 24 對。

**女優組**：
- 只選站內已有至少 2 部作品（`INDEX_READY`）、而且沒有連到對照組的人物。
- 清原美優（小日向みゆう）、涼森玲夢、美咲そのか三人指定進實驗組，各配一位作品數相同的對照。
- 其餘依作品數配對後隨機分組。
- **一色沙羅（28978）的作品中有對照組的 DDK-241，所以不納入試驗**，規格裡只當範例。

**上線前檢查**：
- 女優組要先回讀正式站，確認 robots、canonical、sitemap 都可收錄。
- 不符合的，同組依作品數換人，並在本檔記錄。

## 作品實驗組（30，套用 v1.0）

| # | ID | 格式 | 發布 | 正文字數 | 出演（CC18） |
|---|---|---|---|---|---|
| 1 | [BBAN-601](https://jav.com.tw/works/bban-601/) | selection-analysis-v1 | 2026-09-06 | 666 | 桃瀨日葵、巴光莉 |
| 2 | [DLDSS-530](https://jav.com.tw/works/dldss-530/) | selection-analysis-v1 | 2026-09-06 | 944 | 谷原希美、那賀崎雪音 |
| 3 | [SDJS-390](https://jav.com.tw/works/sdjs-390/) | legacy | 2026-11-29 | 438 | 岩沢香代、沢城美優、國元優華、竹谷瑠花 |
| 4 | [URKK-124](https://jav.com.tw/works/urkk-124/) | legacy | 2026-09-18 | 1017 | 倉木詩織、山下紗和、日向由奈、桜ゆの |
| 5 | [TPIN-102](https://jav.com.tw/works/tpin-102/) | selection-analysis-v1 | 2026-09-22 | 994 | 平泉栞奈、むとうあやか |
| 6 | [MDBK-429](https://jav.com.tw/works/mdbk-429/) | legacy | 2026-09-09 | 921 | 天馬唯、南日菜乃、桜ゆの |
| 7 | [SNOS-434](https://jav.com.tw/works/snos-434/) | legacy | 2026-11-06 | 299 | 初美なのか |
| 8 | [KIBD-355](https://jav.com.tw/works/kibd-355/) | legacy | 2026-09-15 | 902 | 成海美雨 |
| 9 | [DSOD-060](https://jav.com.tw/works/dsod-060/) | legacy | 2026-09-10 | 865 | 彩月七緒 |
| 10 | [SNOS-363](https://jav.com.tw/works/snos-363/) | selection-analysis-v1 | 2026-09-07 | 736 | 雛形みくる |
| 11 | [FWAY-106](https://jav.com.tw/works/fway-106/) | selection-analysis-v1 | 2026-09-06 | 712 | 木村愛心 |
| 12 | [ABF-389](https://jav.com.tw/works/abf-389/) | legacy | 2026-11-07 | 333 | 鈴村愛里 |
| 13 | [MIKR-130](https://jav.com.tw/works/mikr-130/) | legacy | 2026-11-01 | 780 | 佐佐木明希 |
| 14 | [PPPE-454](https://jav.com.tw/works/pppe-454/) | selection-analysis-v1 | 2026-11-16 | 691 | 楪可憐 |
| 15 | [MMPV-005](https://jav.com.tw/works/mmpv-005/) | selection-analysis-v1 | 2026-09-18 | 742 | 松井日奈子 |
| 16 | [SMOK-048](https://jav.com.tw/works/smok-048/) | legacy | 2026-11-04 | 488 | 宍戶里帆 |
| 17 | [PRED-898](https://jav.com.tw/works/pred-898/) | selection-analysis-v1 | 2026-09-17 | 780 | 田村香奈 |
| 18 | [NGOD-358](https://jav.com.tw/works/ngod-358/) | legacy | 2026-09-10 | 1134 | 葉山小百合 |
| 19 | [MIDA-819](https://jav.com.tw/works/mida-819/) | legacy | 2026-11-02 | 820 | himari |
| 20 | [AVSA-462](https://jav.com.tw/works/avsa-462/) | legacy | 2026-11-09 | 320 | 波多野結衣 |
| 21 | [GVH-891](https://jav.com.tw/works/gvh-891/) | selection-analysis-v1 | 2026-11-03 | 686 | 天川空 |
| 22 | [ATID-707](https://jav.com.tw/works/atid-707/) | selection-analysis-v1 | 2026-11-02 | 656 | 桜みお |
| 23 | [PKPD-434](https://jav.com.tw/works/pkpd-434/) | legacy | 2026-09-16 | 962 | 蘆名穗花 |
| 24 | [SPSF-63](https://jav.com.tw/works/spsf-63/) | legacy | 2026-09-23 | 1105 | 光 |
| 25 | [MIDA-851](https://jav.com.tw/works/mida-851/) | legacy | 2026-10-30 | 736 | 風見渚月 |
| 26 | [SQTE-718](https://jav.com.tw/works/sqte-718/) | legacy | 2026-09-14 | 977 | 月野江翠 |
| 27 | [DVAJ-757](https://jav.com.tw/works/dvaj-757/) | legacy | 2026-09-08 | 887 | 宍戸里帆 |
| 28 | [MRSS-192](https://jav.com.tw/works/mrss-192/) | selection-analysis-v1 | 2026-09-15 | 773 | 小野坂唯香 |
| 29 | [DSOD-097](https://jav.com.tw/works/dsod-097/) | legacy | 2026-11-09 | 282 | 天川空 |
| 30 | [HEYZO-3970](https://jav.com.tw/works/heyzo-3970/) | legacy | 2026-11-10 | 263 | 木原あけみ |

## 作品對照組（30，不改名稱層）

| # | ID | 格式 | 發布 | 正文字數 | 出演（CC18） |
|---|---|---|---|---|---|
| 1 | [HEYZO-3917](https://jav.com.tw/works/heyzo-3917/) | selection-analysis-v1 | 2026-09-06 | 649 | 碧惠美、柊麗奈、藤井みなみ |
| 2 | [BBAN-609](https://jav.com.tw/works/bban-609/) | selection-analysis-v1 | 2026-09-06 | 668 | 小野寺舞、和栗ゆゆ |
| 3 | [SKTH-010](https://jav.com.tw/works/skth-010/) | legacy | 2026-11-28 | 333 | 紺野光、深月芽衣、一ノ瀬はずき |
| 4 | [AGAV-184](https://jav.com.tw/works/agav-184/) | legacy | 2026-10-30 | 868 | 吉井美希（伊澤涼子、吉井美希）、桐谷鈴音 |
| 5 | [MUKD-589](https://jav.com.tw/works/mukd-589/) | selection-analysis-v1 | 2026-11-02 | 712 | 斉藤帆夏、桃瀨日葵 |
| 6 | [SDAB-358](https://jav.com.tw/works/sdab-358/) | legacy | 2026-08-27 | 1111 | 相沢澪、要結愛 |
| 7 | [ABF-395](https://jav.com.tw/works/abf-395/) | legacy | 2026-11-06 | 248 | 八掛うみ |
| 8 | [ACZD-250](https://jav.com.tw/works/aczd-250/) | legacy | 2026-09-15 | 897 | 十川亞里沙 |
| 9 | [DLDSS-529](https://jav.com.tw/works/dldss-529/) | legacy | 2026-09-09 | 1149 | 小泉玖美 |
| 10 | [NACT-182](https://jav.com.tw/works/nact-182/) | selection-analysis-v1 | 2026-09-07 | 746 | 月野江翠 |
| 11 | [IPZZ-986](https://jav.com.tw/works/ipzz-986/) | selection-analysis-v1 | 2026-09-06 | 723 | 秋瀬りり |
| 12 | [MGOLD-064](https://jav.com.tw/works/mgold-064/) | legacy | 2026-11-07 | 311 | 澪奈あすみ |
| 13 | [HEYZO-3969](https://jav.com.tw/works/heyzo-3969/) | legacy | 2026-11-01 | 787 | 星島麻帆 |
| 14 | [NGOD-370](https://jav.com.tw/works/ngod-370/) | selection-analysis-v1 | 2026-11-11 | 803 | 那賀崎雪音 |
| 15 | [HOKS-235](https://jav.com.tw/works/hoks-235/) | selection-analysis-v1 | 2026-09-18 | 700 | 冬木舞 |
| 16 | [ATID-690](https://jav.com.tw/works/atid-690/) | legacy | 2026-11-04 | 546 | 妃光莉 |
| 17 | [HSM-090](https://jav.com.tw/works/hsm-090/) | selection-analysis-v1 | 2026-09-17 | 747 | 友江めい |
| 18 | [NNOD-002](https://jav.com.tw/works/nnod-002/) | legacy | 2026-09-11 | 768 | 波多野結衣 |
| 19 | [MIDA-850](https://jav.com.tw/works/mida-850/) | legacy | 2026-11-02 | 850 | 五條戀 |
| 20 | [SNOS-420](https://jav.com.tw/works/snos-420/) | legacy | 2026-11-09 | 340 | 白上咲花 |
| 21 | [PPPE-451](https://jav.com.tw/works/pppe-451/) | selection-analysis-v1 | 2026-11-03 | 697 | 中山文香 |
| 22 | [MIDA-844](https://jav.com.tw/works/mida-844/) | selection-analysis-v1 | 2026-11-01 | 730 | 井上もも |
| 23 | [SUJI-319](https://jav.com.tw/works/suji-319/) | legacy | 2026-09-16 | 855 | 小日向芽瑠 |
| 24 | [MARN-007](https://jav.com.tw/works/marn-007/) | legacy | 2026-10-29 | 346 | 三木環奈 |
| 25 | [START-656](https://jav.com.tw/works/start-656/) | legacy | 2026-10-30 | 667 | 本莊鈴 |
| 26 | [PPPE-440](https://jav.com.tw/works/pppe-440/) | legacy | 2026-09-14 | 949 | 三木環奈 |
| 27 | [UMAN-013](https://jav.com.tw/works/uman-013/) | legacy | 2026-09-08 | 836 | 藤沢麗央 |
| 28 | [MNGS-077](https://jav.com.tw/works/mngs-077/) | selection-analysis-v1 | 2026-09-15 | 713 | 美園和花 |
| 29 | [IPZZ-985](https://jav.com.tw/works/ipzz-985/) | legacy | 2026-11-08 | 484 | 美琴千緒 |
| 30 | [START-650](https://jav.com.tw/works/start-650/) | legacy | 2026-11-09 | 730 | 天神羽衣 |

配對方式：實驗組第 n 篇和對照組第 n 篇是同一對。

## 女優實驗組（20，套用 v1.0）

| # | 人物 ID | CC18 名稱 | 站內作品數 | 作品（前 4） |
|---|---|---|---|---|
| 1 | [cc18-tv-actor-28382](https://jav.com.tw/actresses/cc18-tv-actor-28382/) | 清原美優 | 2 | SNOS-366、SNOS-483 |
| 2 | [cc18-tv-actor-23717](https://jav.com.tw/actresses/cc18-tv-actor-23717/) | 涼森玲夢 | 2 | ABF-383、ABF-403 |
| 3 | [cc18-tv-actor-46711](https://jav.com.tw/actresses/cc18-tv-actor-46711/) | 美咲そのか | 2 | FNS-233、FNS-269 |
| 4 | [cc18-tv-actor-53168](https://jav.com.tw/actresses/cc18-tv-actor-53168/) | 三佳詩 | 2 | ABF-386、ABF-394 |
| 5 | [cc18-tv-actor-29262](https://jav.com.tw/actresses/cc18-tv-actor-29262/) | 小坂日葵 | 2 | CEAD-763、EMBM-055 |
| 6 | [cc18-tv-actor-29367](https://jav.com.tw/actresses/cc18-tv-actor-29367/) | 青井藍 | 2 | DFE-118、MISM-456 |
| 7 | [cc18-tv-actor-49152](https://jav.com.tw/actresses/cc18-tv-actor-49152/) | 渡來楓 | 2 | DOKS-690、DSJH-020 |
| 8 | [cc18-tv-actor-54169](https://jav.com.tw/actresses/cc18-tv-actor-54169/) | 白石透羽 | 3 | SNOS-290、SNOS-330、SNOS-407 |
| 9 | [cc18-tv-actor-30287](https://jav.com.tw/actresses/cc18-tv-actor-30287/) | 木下日葵（花澤日葵） | 5 | ADN-813、ATID-710、DSOD-118、MKMP-758 |
| 10 | [cc18-tv-actor-27703](https://jav.com.tw/actresses/cc18-tv-actor-27703/) | 安達夕莉 | 3 | SNOS-339、SNOS-404、SNOS-484 |
| 11 | [cc18-tv-actor-34578](https://jav.com.tw/actresses/cc18-tv-actor-34578/) | 善場麻美(茉城麻美) | 4 | DOKS-693、FJIN-169、HEZ-933、SQTE-717 |
| 12 | [cc18-tv-actor-54025](https://jav.com.tw/actresses/cc18-tv-actor-54025/) | 柊もみじ | 2 | DSOD-006、DSOD-010 |
| 13 | [cc18-tv-actor-52513](https://jav.com.tw/actresses/cc18-tv-actor-52513/) | 渡部ほの | 2 | MIDA-866、SNOS-344 |
| 14 | [cc18-tv-actor-28175](https://jav.com.tw/actresses/cc18-tv-actor-28175/) | 菊乃らん | 2 | FPRE-246、MANX-034 |
| 15 | [cc18-tv-actor-22133](https://jav.com.tw/actresses/cc18-tv-actor-22133/) | 伊藤舞雪 | 2 | CAWB-019、CAWB-060 |
| 16 | [cc18-tv-actor-28563](https://jav.com.tw/actresses/cc18-tv-actor-28563/) | 九井珠奈緒 | 4 | BBTU-119、RLMP-013、ROYD-361、SORA-657 |
| 17 | [cc18-tv-actor-28929](https://jav.com.tw/actresses/cc18-tv-actor-28929/) | 百田光希 | 2 | MIDA-804、MIDA-843 |
| 18 | [cc18-tv-actor-25568](https://jav.com.tw/actresses/cc18-tv-actor-25568/) | 月野かすみ | 3 | MKMP-758、NLD-034、PRIAN-058 |
| 19 | [cc18-tv-actor-28777](https://jav.com.tw/actresses/cc18-tv-actor-28777/) | 久和原聖羅 | 2 | NSODN-023、SNOS-358 |
| 20 | [cc18-tv-actor-26181](https://jav.com.tw/actresses/cc18-tv-actor-26181/) | 北野未奈 | 4 | AVSA-456、FJIN-173、MIAB-681、MKMP-758 |

## 女優對照組（20，不改名稱層）

| # | 人物 ID | CC18 名稱 | 站內作品數 | 作品（前 4） |
|---|---|---|---|---|
| 1 | [cc18-tv-actor-13288](https://jav.com.tw/actresses/cc18-tv-actor-13288/) | 西宮夢 | 2 | IPZZ-927、IPZZ-968 |
| 2 | [cc18-tv-actor-18894](https://jav.com.tw/actresses/cc18-tv-actor-18894/) | 吉高寧寧 | 2 | FCDSS-117、FNS-271 |
| 3 | [cc18-tv-actor-21946](https://jav.com.tw/actresses/cc18-tv-actor-21946/) | 泉莉音 | 2 | CEMD-885、DOKS-689 |
| 4 | [cc18-tv-actor-53340](https://jav.com.tw/actresses/cc18-tv-actor-53340/) | 綾瀬ことね | 2 | MXGS-1449、NACT-186 |
| 5 | [cc18-tv-actor-29300](https://jav.com.tw/actresses/cc18-tv-actor-29300/) | 渚愛理 | 2 | SNOS-333、SNOS-416 |
| 6 | [cc18-tv-actor-29358](https://jav.com.tw/actresses/cc18-tv-actor-29358/) | 清宮仁愛 | 2 | EBWH-373、PRIAN-055 |
| 7 | [cc18-tv-actor-49940](https://jav.com.tw/actresses/cc18-tv-actor-49940/) | 音無鈴 | 2 | ROYD-357、ROYD-368 |
| 8 | [cc18-tv-actor-54474](https://jav.com.tw/actresses/cc18-tv-actor-54474/) | 持野蓬 | 3 | GVH-879、MADV-643、MVSD-706 |
| 9 | [cc18-tv-actor-1122](https://jav.com.tw/actresses/cc18-tv-actor-1122/) | 推川悠里 | 4 | DVMM-444、RLMP-013、UMAN-012、UMD-1017 |
| 10 | [cc18-tv-actor-27657](https://jav.com.tw/actresses/cc18-tv-actor-27657/) | 八蜜凛 | 3 | FNS-261、FNS-268、MARR-014 |
| 11 | [cc18-tv-actor-29025](https://jav.com.tw/actresses/cc18-tv-actor-29025/) | 逢澤美優 | 4 | EMBM-055、MIAB-677、MKMP-758、MMPB-144 |
| 12 | [cc18-tv-actor-53486](https://jav.com.tw/actresses/cc18-tv-actor-53486/) | 青坂あおい | 2 | DOKS-693、SNOS-358 |
| 13 | [cc18-tv-actor-52226](https://jav.com.tw/actresses/cc18-tv-actor-52226/) | 谷村凪咲 | 2 | FNEW-025、MAAN-1192 |
| 14 | [cc18-tv-actor-27862](https://jav.com.tw/actresses/cc18-tv-actor-27862/) | 尾崎惠梨香 | 2 | MKMP-751、MKMP-758 |
| 15 | [cc18-tv-actor-23647](https://jav.com.tw/actresses/cc18-tv-actor-23647/) | 冬愛琴音 | 2 | NACT-187、TENN-052 |
| 16 | [cc18-tv-actor-28396](https://jav.com.tw/actresses/cc18-tv-actor-28396/) | 羽月乃蒼 | 4 | GVH-878、MKMP-763、PRIAN-054、USAG-100 |
| 17 | [cc18-tv-actor-28871](https://jav.com.tw/actresses/cc18-tv-actor-28871/) | 小那海綾(佐佐波綾) | 2 | MKMP-758、SDDE-773 |
| 18 | [cc18-tv-actor-24460](https://jav.com.tw/actresses/cc18-tv-actor-24460/) | 美乃雀 | 3 | DLDSS-534、DLDSS-541、FCDSS-117 |
| 19 | [cc18-tv-actor-28722](https://jav.com.tw/actresses/cc18-tv-actor-28722/) | 淺野心 | 2 | SNOS-360、SNOS-399 |
| 20 | [cc18-tv-actor-25900](https://jav.com.tw/actresses/cc18-tv-actor-25900/) | 白峰美羽 | 4 | ADN-814、DSOD-072、DSOD-096、DSOD-125 |

## 和其他試驗的協調

- 對照組的正文仍照 `README.md` 的升級隊列改寫，實驗組也一樣，兩組只差名稱層。
- 關鍵字試驗（`keyword-pilot.md`）：
  - A 組 12 篇還沒鎖定，抽樣時要避開本檔 60 篇。
  - C 組女優 20／20 還沒列出名單，建議直接採用本檔的 40 人；或者 C 組避開這 40 人，以免兩種改法混在一起。
- 作品組和女優組的人物沒有重疊：作品組已排除女優組 40 人的所有作品。
- 已知小干擾：桃瀨日葵同時出現在 BBAN-601（作品實驗）和 MUKD-589（作品對照）。驗收時列出，不另外處理。

## 驗收（第 4、8 週）

固定 GSC「台灣／網頁搜尋」，頁面維度。每組比較以下指標：

1. 曝光、點擊、CTR、平均排名，實驗組和對照組比，也和各自的基準比。
2. 曾帶來曝光的查詢類型數：番號、番號加人名、台灣名、日文名、舊名、中文片名。
3. 收錄狀態：URL 檢查的 Google 選定 canonical、是否已收錄。
4. **title 改寫率**：每 2 週抽 10 頁，比對搜尋結果顯示的 title 和本站 `<title>`。

**判定**：
- 實驗組在曝光和查詢類型數明顯優於對照組，而且改寫率低於 20%，就全站推行。
- 否則依改寫原因（太長、和 H1 不一致、文字系統不一致）調整後，再跑一輪。
- 目前曝光量很小（28 天站點總曝光 50），CTR 只作紀錄。
