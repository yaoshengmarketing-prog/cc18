# F 第七批｜比較段落同系列核對

狀態：[草稿 PR #396](https://github.com/yaoshengmarketing-prog/cc18/pull/396)，未合併。依 #358 候選改寫 16 篇已發布作品頁的比較段落。官方商品資料可核對正式系列及片商，但本站目前沒有另一篇已發布作品可同時證實同組；因此保留比較段落，移除跨系列作品連結，改寫成系列收錄範圍與本作公開設定。沒有推定前後作；NHDTC-249 與 XVSR-430 的另一處跨系列比較段落也一併改寫。

| 作品 | 商品資料 |
| --- | --- |
| SKTH-009 | [FANZA](https://video.dmm.co.jp/av/content/?id=1skth00009) |
| SMRA-005 | [FANZA](https://video.dmm.co.jp/av/content/?id=2smra00005) |
| SQTE-738 | [FANZA](https://video.dmm.co.jp/av/content/?id=sqte00738) |
| T-3800075 | [FANZA](https://video.dmm.co.jp/av/content/?id=55t3800075) |
| WAAA-691 | [WANZ](https://wanz-factory.com/works/detail/WAAA691) |
| XVSR-430 | [FANZA](https://video.dmm.co.jp/av/content/?id=xvsr00430) |
| MREC-013 | [Madonna](https://madonna-av.com/works/detail/MREC013) |
| NACT-201 | [FANZA](https://video.dmm.co.jp/av/content/?id=h_237nact00201) |
| NEO-856 | [FANZA](https://video.dmm.co.jp/av/content/?id=neo00856) |
| NHDTC-249 | [Natural High](https://www.naturalhigh.co.jp/all/nhdtc-249/) |
| NSFS-514 | [FANZA](https://video.dmm.co.jp/av/content/?id=nsfs00514) |
| PRED-362 | [Premium](https://premium-beauty.com/works/detail/PRED362) |
| REBD-1069 | [FANZA](https://video.dmm.co.jp/av/content/?id=rebd1069) |
| ROYD-359 | [FANZA](https://video.dmm.co.jp/av/content/?id=royd00359) |
| SKMN-014 | [FANZA](https://video.dmm.co.jp/av/content/?id=skmn00014) |
| SKTH-007 | [FANZA](https://video.dmm.co.jp/av/content/?id=1skth00007) |

三遍差異審閱：①檔案與段落範圍；②舊段與新段逐篇對讀；③系列、片商、來源 URL、正文漢字數及品質檔 SHA-256 反查。五項逆查：①是否有真同系列同片商的已發布站內頁；②是否殘留跨系列作品連結；③原有段落及中文長度是否減少；④日期、片長、人物身分或官方數字是否被改寫；⑤受保護頁、排除規則、圖片、URL、轉址和 noindex 是否受影響。逐項未見違規；完整統計與測試結果待補。

`npm run content:validate` 通過（0 blocker），`git diff --check` 通過。16 頁版本的完整 `npm run validate` 通過，建置 2,618 頁，站內連結檢查通過。16 篇正文漢字數均增加，16 份品質檔 SHA-256 均吻合，改動頁已無跨作品站內連結。手機／桌機預覽截圖與合併後正式站複查未執行。本批不合併、不上線。
