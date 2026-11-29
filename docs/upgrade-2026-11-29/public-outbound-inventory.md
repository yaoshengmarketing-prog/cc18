# 公開外連盤點（2026-11-29，main `05287d27`）

範圍：前台會輸出給讀者的外連。內部溯源網址（`sourceUrl`、source-records）保留在資料裡，不刪頁、不改本站作品網址。

## 模板（修正前）

| 位置 | 原輸出 | 問題 | 修正 |
| --- | --- | --- | --- |
| 作品頁頁首按鈕 `works/[id].astro` | `href={review.data.sourceUrl}`，656 篇為 `cc18.tv/player.php` | 播放器路徑 | 有官方／商品資料頁才連出；否則只顯示「來源：CC18」 |
| 作品頁文末「資料來源／本作來源」 | 同上 | 同上 | 同上 |
| 短片未完成時 `VideoPlayer.astro` | `先到 CC18 查看作品` → sourceUrl | 播放器路徑 | 改連官方／商品資料頁，沒有就不放連結 |
| 首頁精選次按鈕 `index.astro` | `前往 CC18 作品頁` → featured.sourceUrl | 播放器路徑 | 同上 |
| 全域頁首 `BaseLayout.astro` | `前往 CC18` → `https://cc18.tv/` | 來源站首頁，非純資料頁 | 改為純文字「來源檔：CC18」，不設 href |
| 全域頁尾 | `CC18 官方作品站` → `https://cc18.tv/` | 同上 | 同上 |
| 資料卡 `WorkFacts.astro` 官方來源列 | official-facts / officialSources 的 URL | 多為片商官網或 FANZA 商品頁 | 保留；這是可公開的資料頁 |
| 封面圖 `coverUrl`（`cc18.tv/preview/...jpg`） | `<img src>` | 圖檔，不是播放連結 | 維持圖檔，不做成播放器連結 |

例外：`CC18-DEMO-001` 的 `sourceUrl` 是 `https://cc18.tv/`（站首頁，不是 player.php），同樣不公開連出。

## 正文 Markdown

- 656 篇正文含 `cc18.tv/player.php` 連結，約 1,412 處。
- 另有片商官網與 FANZA 商品頁連結（應保留）。
- 對照組 30 篇不直接改稿。改用 `remarkUnlinkPlaybackSources` 在渲染時把播放器連結改成純文字（例如「來源頁」），官方／商品資料連結不變。

## 不做

- 不刪作品頁、不改 `https://jav.com.tw/works/<id>/`。
- 不把內部 `sourceUrl` 從 frontmatter 或 source-records 刪掉，只是前台不再輸出播放連結。
