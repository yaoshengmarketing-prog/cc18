# I2 batch40 最終研究與補欄報告

PR：#394；分支：`codex/next-i-batch40-20261211`。保留 draft，不合併。

## 範圍與計數

最後一批實際為 **28 人**。逐人研究覆蓋 28 人，不代表 28 人全部有新資料。相對本輪固定基線 `e514658b`，原缺 137 目標格，先前補 24 格，本次補 27 格，累計補 **51 格／18 人**，剩 **86 格／18 人**。七項目標共 196 格，目前完整 110 格。來源等級校正另有 6 人 29 格，僅追加 A 並保留舊 B 條目，不算新增目標格。

本次實改 15 人 27 格。原有 source values／URL／異說及 gradefix 的所有舊物件逐筆比對 `10ed73de`，113 筆舊 fact 物件全部逐筆相等保留。作品正文、標題、URL、官方數字、圖片、連結及排除清單未修改。

## 查找覆蓋與限制

逐人來源紀錄共 132 次：讀到頁面 81、只有搜尋摘要 16、未能讀取 35。每人嘗試 3–7 個不同主機；未讀到的頁面不當作確認未刊。完整 URL、日期、讀取狀態、可見內容、未解欄位與後續方向見 source-review.json。候選匯入不等於逐頁研究；本報告只對這次列出的實查紀錄負責。

保留空白的原因包括官方／公開頁未列值、無法讀取、同名身份不能確認、只有作品表而無首次明示、移籍首作與最初出道不明。生日沒有從年齡推算。大原伶菜生日已採公開月日 10-30，生年未知另列 1 人；不產生 JSON-LD birthDate。身份風險：神楽ゆら同名未成年 VTuber 不採；樹ノ宮怜衣與森あやみ不合併；永塚紗耶與佐野秋帆不合併；SDJS-390 三人的變動快取不交叉帶值；梨音不猜日文名。

## 本次採納

| ID | 人物 | 欄位 | 採納值 | 等級 |
|---|---|---|---|---|
| 54805 | 喜多美あいり | debut_work | ROE-522 | A |
| 54819 | 香椎もか | debut_work | KUSE-045 | C |
| 54819 | 香椎もか | bust_cm | 96 | C |
| 54819 | 香椎もか | waist_cm | 56 | C |
| 54819 | 香椎もか | hip_cm | 89 | C |
| 54821 | 大原伶菜 | debut_work | IDPC-001（日本出道） | A |
| 54824 | 今井なつめ | debut_work | CAWB-077 | A |
| 54845 | 樹ノ宮怜衣 | debut_work | FAYS-018 | C |
| 54871 | 南えな | debut_work | SDAM-186 | A |
| 54877 | 夏目琴理 | debut_work | EBWH-392 | A |
| 54878 | 西条ありさ | debut_work | PPPE-459 | A |
| 565 | 橫山夏希 | birth_date | 1991-12-25 | C |
| 565 | 橫山夏希 | waist_cm | 65 | C |
| 6713 | 阿當真子 | birth_date | 1981-05-15 | A |
| 6713 | 阿當真子 | height_cm | 163 | A |
| 6713 | 阿當真子 | bust_cm | 86 | A |
| 6713 | 阿當真子 | waist_cm | 58 | A |
| 6713 | 阿當真子 | hip_cm | 86 | A |
| 6713 | 阿當真子 | cup | G | C |
| 6713 | 阿當真子 | debut_work | 現役レースクイーン★萌 Go!Go!…オーディション編 | C |
| 75 | 篠田優 | debut_work | SEK-003 | C |
| 8297 | 仲村美羽 | birth_date | 1991-03-14 | C |
| 8297 | 仲村美羽 | debut_work | TEK-092 | A |
| 892 | 鈴村愛里 | debut_work | EDD-218 | C |
| 926 | 夢乃愛華 | debut_work | SOE-927 | A |
| 957 | 白石茉莉奈 | debut_work | STAR-444 | C |
| 54821 | 大原伶菜 | birth_date | 10-30 | C |

出道僅存中性品番／節錄：IDPC-001 限日本出道；CAWB-077 為標準版，078 為特典版；樹ノ宮怜衣限該署名首作；合沢萌採首次 h.m.p 記載，與後續 MAXING 移籍首作分開。DVD、配信日期分列於來源註記；未確定日期的品番也先收錄。

## 剩餘欄位與網站

| ID | 人物 | 剩餘欄位 | 本次嘗試網站（各 URL／狀態見 JSON） |
|---|---|---|---|
| 54764 | 星乃菜穂 | birth_date、height_cm、bust_cm、waist_cm、hip_cm、cup、debut_work | www.dmm.co.jp、all-about-av-actresses.com、avsagashi.com、seesaawiki.jp |
| 54782 | 奏たまき | 無 | www.ys-entertainment.jp、moodyz.com、gamoblog.net、namaezukan.com |
| 54801 | 桐谷エマ | 無 | s1s1s1.com、joyu-lab.jp、www.jp-av-lover.net、namaezukan.com、voice-avi.com |
| 54804 | 永塚紗耶 | birth_date、height_cm、bust_cm、waist_cm、hip_cm、cup、debut_work | video.dmm.co.jp、www.suruga-ya.jp、avbom.co.kr、seesaawiki.jp、db.avjoho.com |
| 54805 | 喜多美あいり | birth_date、height_cm、bust_cm、waist_cm、hip_cm | madonna-av.com、db.avjoho.com、avsrch.com、shukanoshi.com、www.cscsh.com |
| 54819 | 香椎もか | birth_date | video.dmm.co.jp、www.dmm.co.jp、db.avjoho.com、www.cscsh.com、findherav.com |
| 54821 | 大原伶菜 | bust_cm、waist_cm、hip_cm | ideapocket.com、voice-avi.com、joyu-lab.jp |
| 54824 | 今井なつめ | height_cm、bust_cm、waist_cm、hip_cm、cup | kawaiikawaii.jp、www.ys-entertainment.jp、www.jp-av-lover.net、www.videofanz.com、all-about-av-actresses.com |
| 54845 | 樹ノ宮怜衣 | birth_date、height_cm、bust_cm、waist_cm、hip_cm、cup | video.dmm.co.jp、avjoyuguide.com、avcolle.com、seesaawiki.jp、db.avjoho.com |
| 54853 | 神楽ゆら | birth_date、height_cm、bust_cm、waist_cm、hip_cm、cup、debut_work | www.dmm.co.jp、www.dbjav.com、unifi.rp-l.com、vtuber.official.jp |
| 54867 | 沢城美優 | birth_date、height_cm、bust_cm、waist_cm、hip_cm、cup、debut_work | www.dmm.co.jp、video.dmm.co.jp、seesaawiki.jp、dougadb.com |
| 54868 | 國元優華 | birth_date、height_cm、bust_cm、waist_cm、hip_cm、cup、debut_work | www.dmm.co.jp、video.dmm.co.jp、seesaawiki.jp、actress-file.com |
| 54869 | 竹谷瑠花 | birth_date、height_cm、bust_cm、waist_cm、hip_cm、cup、debut_work | www.dmm.co.jp、video.dmm.co.jp、seesaawiki.jp、unifi.rp-l.com |
| 54871 | 南えな | 無 | actenter.com、sod-select.com、voice-avi.com、joyu-lab.jp |
| 54872 | 渡会日菜 | birth_date、height_cm、bust_cm、waist_cm、hip_cm、cup | sod-select.com、xcity.jp、db.avjoho.com |
| 54877 | 夏目琴理 | 無 | av-e-body.com、joyu-lab.jp、voice-avi.com |
| 54878 | 西条ありさ | birth_date | oppai-av.com、av.nanitalk.com、db.avjoho.com、www.cscsh.com |
| 5493 | 愛 | birth_date、height_cm、bust_cm、waist_cm、hip_cm、cup、debut_work | www.giga-web.jp、video.dmm.co.jp、cc18.tv、db.avjoho.com、seesaawiki.jp |
| 5639 | 高瀨里奈 | debut_work | moodyz.com、www.dmm.co.jp、www.taxiu.net、hito-tsunagi.jp、www.allcinema.net |
| 565 | 橫山夏希 | debut_work | findherav.com、www.theidolbase.com、www.weikezhibo.com、www.a-up.info、tktktkooo.livedoor.blog、d.namu.moe |
| 6418 | 梨音 | birth_date、height_cm、bust_cm、waist_cm、hip_cm、cup、debut_work | www.heyzo.com、video.dmm.co.jp、cc18.tv、db.avjoho.com、seesaawiki.jp |
| 6713 | 阿當真子 | 無 | attackers.net、www.dmm.co.jp、avsagashi.com、ja.everybodywiki.com |
| 75 | 篠田優 | 無 | kawaiikawaii.jp、hitomissav.com、zh.wikipedia.org、www.avfzk.com |
| 8297 | 仲村美羽 | 無 | www.t-powers.co.jp、www.mutekimuteki.com、s1s1s1.com、eiga.com、zh.wikipedia.org、av-deep-guide.com、www.suruga-ya.jp |
| 892 | 鈴村愛里 | 無 | official.nax-pro.com、www.mgstage.com、avdbs.blogspot.com、zh.wikipedia.org、blog.kskjapan-store.com |
| 90 | 風間由美 | debut_work | kazamayumi.com、greenfunding.jp、av-deep-guide.com、zh.wikipedia.org |
| 926 | 夢乃愛華 | 無 | moodyz.com、s1s1s1.com、joyu-lab.jp、av-deep-guide.com |
| 957 | 白石茉莉奈 | 無 | attackers.net、sakaba.sod.co.jp、av-deep-guide.com、zh.wikipedia.org、cinema.eiga.com |

## 三讀與反向查核

1. 對照兩輪工單與最新資料規則：28 人覆蓋、保留舊來源、只補缺格；沒有縮小驗證、改排除或操作其他 PR。
2. 重讀本次 15 份人物補充與逐人未解紀錄：確認顯示藝名、source facts 分離，未寫露骨敘述或私人資料。
3. 數值／日期／名字逐條對來源記錄；新增官方片商採 A，公開庫採 C 並標網路公開資料整理，異說有 URL。

反查五處：橫山生日同頁舊欄 1992 與正文更正 1991 分開保留；香椎頁面年齡推算的生年拒用；合沢萌由公開藝名與演藝歷史確認同人且不把移籍當首次；今井 CAWB-077／078 版本分清；大原 IDPC-001 不宣稱全球首次出道。官方 CAWB-077、EBWH-392、PPPE-459、SOE-927 及 ROE-522／IDPC-001 原頁另查。

## 驗證與交付

- 完整 `npm run validate`：最終全量通過（最後 MM-DD 變更之後重跑），exit 0。
- `node --test tests/data-completeness.test.mjs`：9／9 通過；加 public-profile 共 16／16 通過。
- `npm run lastmod:test`、`git diff --check`：10／10 通過；diff check 通過。
- 可見中文字對 main：28 人逐頁紀錄，負差 0 頁；作品正文與其他區塊未改。
- CI／Cloudflare：待此輪 head 推送後確認；不沿用 gradefix 舊 head 的綠燈。
- 預覽／正式站截圖：依 review-checklist 由審查端自行做；建議抽查 6713、565、54821、54824、957 手機 390 與桌面 1200 的欄位、異說、來源連結。未合併，沒有宣稱已上線。
- 推送後立即移除工作副本並 prune；最終報告更新 PR head 與 CI。
