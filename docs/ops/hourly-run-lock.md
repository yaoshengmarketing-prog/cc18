# 每小時 Editorial 執行鎖

Windows Task Scheduler 的入口是 ops 目錄下的 `hourly/run-editorial.ps1`。將本 repo 的 `scripts/editorial/hourly-run-lock.ps1` 放在該入口旁。入口在既有 Editorial 鎖檢查通過後、安裝 console control handler 前，以以下程式取代原先的 `run.lock` 判斷與寫入：

```powershell
try {
  . (Join-Path $hourlyRoot 'hourly-run-lock.ps1')
  $hourlyLock = Enter-HourlyRunLock -Path $lockPath -LogPath $log
} catch {
  Write-Log "ERROR: could not acquire hourly run.lock: $($_.Exception.Message)"
  exit 1
}
if (-not $hourlyLock.Acquired) {
  Write-Log "SKIP: $($hourlyLock.Message)"
  exit 0
}
if ($hourlyLock.Archive) {
  Write-Log "INFO: stale hourly run.lock archived -> $($hourlyLock.Archive)"
}
```

入口維持原來按 PID 釋放鎖的收尾。鎖同時滿足檔案時間超過 90 分鐘、內有合法 PID、PID 已不存在時，才改名保留原檔並取得新鎖。讀不到 PID、仍在執行或時間未到，都保留原鎖。

Wrangler 的每次 D1 呼叫上限為 5 分鐘，超時會停止 Wrangler 程序，並回報資料庫與超時長度。超時後不重送。測試使用模擬程序與暫存鎖。

```powershell
node --test tests/wrangler-queue-timeout.test.mjs
powershell -NoProfile -ExecutionPolicy Bypass -File tests/hourly-run-lock.test.ps1
```
