# F19 同系列比較修補回報（2026-12-11）

草稿 PR：[ #408](https://github.com/yaoshengmarketing-prog/cc18/pull/408)；分支 `codex/next-f-series-batch19-20261211`；僅供審查，未合併。本包修改 8 頁：ABF-393、ABF-394、ATID-707、CLOT-043、CLOT-044、DSOD-060、EKDV-828、EKDV-831。

## 逐頁資料與改動

| 番號 | 官方系列核對來源 | 本次比較結果 | 正文 CJK 前→後 |
| --- | --- | --- | --- |
| ABF-393 | [PRESTIGE 作品頁](https://www.prestige-av.com/goods/1d564b23-4604-44b7-9967-6543b9a8d7f9?skuId=ABF-393) | 目前無同系列已發布 sibling；移除 ABF-385 跨系列對照 | 1187→1290 |
| ABF-394 | [PRESTIGE 作品頁](https://www.prestige-av.com/goods/d13493fa-bc16-47be-bb8c-60aa70477e52?skuId=ABF-394) | 目前無同系列 sibling；比較段與適合段均移除 ABF-386 跨系列推薦 | 591→729 |
| ATID-707 | [ATTACKERS 作品頁](https://attackers.net/works/detail/ATID707) | 官網系列欄可讀；目前無同系列 sibling，移除 ADN-813 跨系列連結 | 722→830 |
| CLOT-043 | [FANZA DVD 頁](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=h_237clot043/) | 官方系列不同於 CLOT-044，故不互連 | 755→866 |
| CLOT-044 | [FANZA DVD 頁](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=h_237clot044/) | 官方系列不同於 CLOT-043，且 MXGS-1452 亦無同系列證據，故不列 | 727→863 |
| DSOD-060 | [ダスッ！作品頁](https://dasdas.jp/works/detail/dsod060) | 目前無同系列 sibling；移除 NSODN-025 跨系列對照 | 356→501 |
| EKDV-828 | [FANZA DVD 頁](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=ekdv828/) | 與 EKDV-831 官方系列欄相同，且兩頁已發布；改為連 EKDV-831 | 350→483 |
| EKDV-831 | [FANZA DVD 頁](https://www.dmm.co.jp/mono/dvd/-/detail/=/cid=ekdv831/) | 保留同系列 EKDV-828；其他跨系列 EKDV-826 推薦改寫 | 584→668 |

既有 `data/official-facts` 快照保存官方系列欄與原查核日；本次 ATTACKERS 官網可直接讀取 ATID-707 的系列欄，其餘 PRESTIGE、ダスッ！與 FANZA 頁在目前工具無法重讀，沒有冒稱重新核實。8 頁系列值逐一查全站 `data/official-facts` 的精確相同值，EKDV-828／831 是本包唯一可證實的同系列站內配對。原待查 ABF-382 與 ABF-386 兩份既有官方快照系列相同，ABF-382 原比較段已正確相連，本包未改。

## 三遍文字與五項反查

1. 對照派工與禁改範圍：只改比較段與必要的周邊跨系列句、QA hash；原段落數、FAQ、圖片、日期、版本片長、frontmatter 標題均保留。未碰受保護頁、控制組、排除清單、網址、轉址或索引。
2. 通讀改後全文：無 sibling 的段落說明缺少可列作品；EKDV-828／831 互相連到同系列並說明共同開場及演員、接觸對象差異。各頁語境分別寫，不把同一套句子機械套頁。
3. 逐筆核對：系列名稱、片商、出演者、日期與片長對既有官方快照；本次未改原數值或來源事實。QA 中過期的跨系列證據句已修正，`review_sha256` 依 Markdown 原始位元組重算。

五項反向檢查：①是否把同片商誤作同系列：CLOT-043／044 明確分開；②同系列連結是否真的雙方已發布：EKDV-828／831 均為 published；③是否把品番大小推成順序：全文未寫前後作；④正文 CJK 是否降低、段落是否消失：表中八篇均增加且段落未刪；⑤跨系列連結是否殘留於比較段外：已檢查本包正文 `/works/` 內鏈，僅 EKDV 配對保留。標題與 H1 凍結未動。

## 驗證與待審

`npm run content:validate`：949 已發布、951 總頁、0 blocker；`git diff --check` 通過。完整 `npm run validate` 成功，含建置與站內連結稽核（0 broken links）。提交後 `npm run lastmod:refresh`、`npm run lastmod:test` 成功（10/10）；PR 最新 head CI 待查。未合併。

手機 390px 與桌機 1200px 的全頁預覽及上線後截圖由審查端操作、查看：檢查八頁比較段、EKDV 互連、目錄、主要按鈕、圖片、外連與橫向捲動。本站尚未上線，無正式站截圖路徑。
