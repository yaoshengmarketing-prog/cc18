# F29 同系列比較修補回報（2026-12-11）

草稿 PR：[#418](https://github.com/yaoshengmarketing-prog/cc18/pull/418)；分支 `codex/next-f-series-batch29-20261211`；僅供審查，不合併。本包修改 FNS-253、MUKD-590、SDAM-179 三篇。

## 逐頁結果

| 番號 | 官方系列依據 | 比較段結果 | 正文 CJK 前→後 |
| --- | --- | --- | --- |
| FNS-253 | 既有 [FALENO 官方作品頁](https://faleno.jp/top/works/fns253/) 的 `data/official-facts/FNS-253.json` 快照：`series_status: unlisted` | 移除 FNS-243、DSOD-069 同演員／豪雨跨系列比較，保留成年大學生返鄉與母校避雨界線 | 1097→1198 |
| MUKD-590 | 既有 [無垢官方作品頁](https://muku.tv/works/detail/MUKD590) 快照：系列「制服フェティシズム」、片商「無垢」；本站無已核實同系列 sibling | 移除 MUDR-406、MUDR-409 同片商制服題材連結，保留系列段與角色年齡不得推估的說明 | 737→794 |
| SDAM-179 | 既有 [SOD 官方作品頁](https://sod-select.com/video/30403) 快照：`series_status: unlisted` | 移除 SDAM-181、SDJS-382 同片商出道／職場跨系列比較，保留 24 歲與財務宣傳故事的資料界線 | 842→929 |

三個官方頁面本輪由一般網頁讀取器回傳錯誤，Anysearch 則回覆免費額度耗盡；因此本包依 repo 既有 `official-facts` 快照和 `source-records` 逐頁核對，不宣稱當日即時重新取得外站頁面。官方系列未列不等於官方斷言「無系列」。MUKD-590 的「少女」「制服」並非官方明示高校生或未滿 18 歲；FNS-253 來源明寫當前為大學生，SDAM-179 明寫 24 歲。年齡未明且文案含「為了快點長大」的 MIDA-786 本輪沒有修改。

## 三遍差異與五項反向檢查

1. 對照派工：只改比較段、必要周邊跨系列句及 QA hash；保留三頁首 H2、frontmatter title／seoTitle／socialTitle、來源原題、官方日期及片長、圖片、原有段落、FAQ、URL 與索引狀態。
2. 逐頁通讀：FNS-253 的校舍是大學生返鄉舊地；MUKD-590 以服裝造型辨識但不推估角色學制；SDAM-179 的債務與經歷仍只作宣傳前提，沒有改寫成演員真實履歷。沒有補寫觀看觀察。
3. 逐筆核對：官方快照系列狀態、來源作品身分、正文 CJK、改後所有 `/works/` 比較連結與 QA `review_sha256`。SHA 依 Markdown 原始 UTF-8 位元組重算。

反向檢查：①同演員、同片商、題材及前綴未冒充系列；②三頁比較段不含跨系列作品連結；③正文 CJK 全增加，原有段落／圖片／資料說明沒有刪除；④大學生、24 歲與年齡未明三種來源陳述沒有互相混淆；⑤原有發售日與 DVD／配信分鐘未更動。未碰受保護頁、控制組、排除清單，沒有轉址、下架或 noindex。

## 驗證與待審

`npm run content:validate`：950 已發布、952 總頁、0 blocker；完整 `npm run validate` 通過，建置後內部壞鏈 0；`git diff --check` 與 `lastmod:test`（10/10）通過。PR CI 待填。未合併。

審查端須在預覽及上線後，以手機 390px、桌機 1200px 各截全頁並查看三頁比較段、目錄、主要按鈕、圖片與橫向捲動。本站尚未上線，無正式站截圖路徑。
