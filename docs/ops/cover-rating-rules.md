# 封面還原度採集與評分

每輪核對本輪選定的作品。先核對官方商品頁、正式番號和商品版本。只用同一版本的官方非露骨商品封面及 2～3 張各自獨立的官方非露骨劇照。逐張確認圖檔可讀、畫面合格、人物正確，封面、拼貼與重複圖都不能當成劇照。劇照優先選正面、表情自然、雙眼及五官清楚的畫面，避開閉眼或臉被遮住的畫面。年齡須有公開來源支持每位演出者在該版本發行時已成年，演員身分或年齡不明就略過。官方原文涉及既有未成年內容限制時略過。

| 評分項目 | 欄位 | 滿分 |
|---|---|---:|
| 五官輪廓 | facial_features | 30 |
| 臉型 | face_shape | 20 |
| 膚質美白與磨皮 | skin | 20 |
| 妝感與睫毛 | makeup | 15 |
| 身材線條 | body_lines | 15 |

各項填 0 到滿分的整數，總分為五項加總。可見落差大就據實給低分。沿用 0～69 落差明顯、70～84 微幅修圖、85～100 高還原。短評直接指出臉或身形哪裡相近、哪裡有落差。衣服、配件、髮型、打光、色調、背景、布景和道具一律不採計，也不寫進評語。禁止「依據樣品圖比對」「僅供參考」「未觀看正片」「不代表實際」等套話，亦不聲稱看過正片。原因標籤可留空，只採用符合本作的臉或身形標籤。可用值為「臉修尖」「膚色修白」「磨皮過重」「睫毛落差大」「腰線修窄」。

## 交付欄位

合格結果新增至 `data/official-facts/<番號>.json` 的 `cover_comparison`。用下列欄位交付。

- `source`、`source_label` 填作品官方商品頁 HTTPS 網址及名稱，逐字對照該作品 official-facts 的同一筆 `sources`。只有符合現有來源的商品才可評分。
- `version` 填官方商品版本識別，須足以區別配信、DVD、Blu-ray 或再版。FANZA 配信版在這欄一併填商品頁的 CID，封面與劇照也須對應該 CID。
- `cover`、`samples` 分別填官方封面 HTTPS 圖片網址及 2～3 個官方劇照 HTTPS 圖片網址。不猜網址。
- `performer` 填短評實際評到的演員，採 `performers_ja` 原值。`adults` 逐人填 `name`（同一份名單的原值）、`source`（公開 HTTPS 年齡證據網址）、`evidence`（足以核對發行時已成年的具體證據）、`confirmed_at_release: true`。只記有來源支持的公開資訊。
- `verified_same_version` 與 `verified_non_explicit` 逐張核對完成後才填 `true`。
- `scores` 填上表五個欄位，`score` 填總分，`checked_at` 填台灣日期 YYYY-MM-DD，`conclusion` 填具體短評，`tags` 填符合的標籤陣列。

缺官方圖、圖檔無法確認、版本不明、成人證據不足、任何項目無法據實評分，或作品受保護時，記下番號及原因，沿用原有文章流程。已有評分不覆寫，既有兩份封面資料不回填。

Hourly 和 Backfill 的 Editorial 回應使用頂層 `cover_comparison`，由 runner 寫入本作 official-facts，隨 checkpoint 驗證及發布。OldFix 在本輪工作副本以 `node scripts/editorial/record-cover-rating.mjs <番號>` 從標準輸入接收單一評分 JSON。此指令只可能新增本作 official-facts 的 `cover_comparison`，由同輪頁面檢查與 PR 接手。發布程式在檢查前，把已發布且通過驗證的新番號追加到 `data/cover-comparison-verified.json`。OldFix 的評分先隨該輪 PR 發布，首次成功的新片或補收發布會把它同步到總檔。既有番號優先保留。缺資料時略過指令。驗證使用既有 `content:validate`、`cover-check:test` 及搜尋檢查。上線後以番號和已核對姓名查找實際作品。
