# F31 同系列比較修補回報（2026-12-11）

草稿 PR：[F31 #420](https://github.com/yaoshengmarketing-prog/cc18/pull/420)；分支 `codex/next-f-series-batch31-20261211`；僅供審查，不合併。本包修改 GENM-025、HNDS-061、NGOD-355、NSODN-025、USAG-100、OREMO-606、RLMP-013 七篇。

## 逐頁結果

| 番號 | 官方系列依據 | 比較段結果 | 正文 CJK 前→後 |
| --- | --- | --- | --- |
| GENM-025 | 既有 [FANZA 配信頁](https://video.dmm.co.jp/av/content/?id=genm00025) 官方快照：系列未列 | 移除 MIDV-232／006、FSDSS-789／686 同演員場景對照，保留山中與車內企劃線索 | 841→902 |
| HNDS-061 | 既有 [本中官方頁](https://honnaka.jp/works/detail/HNDS061) 快照：系列未列 | 移除 AVSA-462、CJOD-543、GVG-362、GVH-885、JJDA-083、NNOD-002 同演員對照，保留十週年銷售挑戰與版本說明 | 1114→1248 |
| NGOD-355 | 既有 [FANZA DVD 頁](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=ngod355/) 快照：系列未列 | 移除 DOKS-690、DLDSS-530、BIJN-290、NGOD-370／358 演員及片商對照，保留母親與婚約者前提 | 915→1040 |
| NSODN-025 | 既有 [FANZA DVD 頁](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=nsodn025/) 快照：系列未列 | 移除 DSOD-060、PPPE-449、NSODN-028 同演員／同片商對照，保留丈夫第一人稱疑問 | 791→899 |
| USAG-100 | 既有 [FANZA 配信頁](https://video.dmm.co.jp/av/content/?id=usag00100) 快照：系列未列 | 移除 PRIAN-054、GVH-878、MKMP-763 同演員題材連結，FAQ 改問同系列可否核對；保留人物頁入口 | 940→1033 |
| OREMO-606 | 既有 [FANZA 配信頁](https://video.dmm.co.jp/av/content/?id=oremo606) 快照：系列未列 | 移除 TKG-003／004 跨系列連結，保留雙人組合與身分未核的說明 | 675→711 |
| RLMP-013 | 既有 [FANZA DVD 頁](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=rlmp013/) 快照：系列未列 | 移除 ROYD-361、DVMM-444 同演員／家庭題材比較，FAQ 保留集訓與版本界線 | 1254→1327 |

七篇的官方系列欄均未列，本站暫無可核實同系列的已收錄 sibling，因此保留比較段位置並明說暫無可列作品。系列欄空白不推成官方斷言「無系列」。本輪沒有逐頁重新取得外站內容，依 repo 的 `data/official-facts` 與來源快照核對，不宣稱即時查證。USAG-100 來源明寫女大學生；RLMP-013 的「小鬼」和其他頁的親屬稱謂不作年齡推斷，來源未明列國小、國中、高校生或未滿 18 歲。

## 三遍差異與五項反向檢查

1. 對照派工：僅改比較段、必要周邊跨系列句與對應 QA；保留首 H2、title／seoTitle／socialTitle、原題、段落、FAQ、圖片、官方日期和 DVD／配信版片長。無刪頁、轉址、下架、noindex。
2. 逐頁通讀：GENM-025 保留山中與車內題材；HNDS-061 保留銷售任務；NGOD-355 保留婚約家庭衝突；NSODN-025 保留婚姻主觀視角；USAG-100 保留償債動機；OREMO-606 保留匿名雙人資料缺口；RLMP-013 保留球隊集訓與非自願題材界線。無新增實看結論或人物真實履歷。
3. 逐筆核對：七份官方快照的番號、系列狀態與版本；改後正文 CJK 與 `/works/` 連結逐頁計數；QA `review_sha256` 依 Markdown 原始 UTF-8 位元組重算。

反向檢查：①同演員、同片商、角色稱謂、相似題材與前綴未冒充系列；②七篇正文比較段跨系列 `/works/` 連結均為 0；③七篇 CJK 全增加，原有段落位置仍在；④官方發售日與 DVD／配信分鐘保持各自版本，未混寫；⑤受保護頁、控制組、索引、圖片、來源原題皆未更動。OREMO-606 僅移除指向 TKG-003／004 的連結，未修改受保護 TKG 頁。

## 驗證與待審

`npm run content:validate` 通過（951 篇已發布、953 份檔案、0 blocker）；`npm run validate` 全部通過（918 個可索引作品、0 站內壞連結）；`npm run lastmod:refresh` 寫入 918 筆，`npm run lastmod:test` 10/10 通過；`git diff --check` 通過。PR CI 待填。未合併。

審查端須在預覽及上線後，以手機 390px、桌機 1200px 各截全頁並查看七頁比較段、FAQ、主要按鈕、圖片與橫向捲動。本站尚未上線，無正式站截圖路徑。
