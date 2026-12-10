function Enter-HourlyRunLock {
  param(
    [Parameter(Mandatory)][string]$Path,
    [Parameter(Mandatory)][string]$LogPath
  )

  $mutex = [Threading.Mutex]::new($false, 'Global\CC18-HourlyRunLock')
  $ownsMutex = $false
  try {
    try {
      $ownsMutex = $mutex.WaitOne(0)
    } catch [Threading.AbandonedMutexException] {
      $ownsMutex = $true
    }
    if (-not $ownsMutex) {
      return @{ Acquired = $false; Message = 'another hourly runner is acquiring the lock' }
    }

    if (Test-Path -LiteralPath $Path) {
      $item = Get-Item -LiteralPath $Path -ErrorAction Stop
      $lockText = Get-Content -LiteralPath $Path -Raw -ErrorAction Stop
      $lockPid = 0
      if ($lockText -match '(?m)^PID=([0-9]+)\r?$') {
        [void][int]::TryParse($Matches[1], [ref]$lockPid)
      }
      if ($lockPid -le 0) {
        return @{ Acquired = $false; Message = "hourly lock has no valid PID: $Path" }
      }
      if ([datetime]::UtcNow - $item.LastWriteTimeUtc -le [timespan]::FromMinutes(90)) {
        return @{ Acquired = $false; Message = "hourly lock is at most 90 minutes old: $Path" }
      }
      if (Get-Process -Id $lockPid -ErrorAction SilentlyContinue) {
        return @{ Acquired = $false; Message = "previous run still active PID=$lockPid lock=$Path" }
      }
      $archive = "$Path.stale-$([datetime]::UtcNow.ToString('yyyyMMdd-HHmmssfff'))-pid$lockPid"
      [IO.File]::Move($Path, $archive)
    }

    $record = "PID=$PID`r`nSTARTED=$([datetime]::Now.ToString('o'))`r`nLOG=$LogPath`r`n"
    $bytes = [Text.Encoding]::UTF8.GetBytes($record)
    $stream = [IO.File]::Open($Path, [IO.FileMode]::CreateNew, [IO.FileAccess]::Write, [IO.FileShare]::None)
    try {
      $stream.Write($bytes, 0, $bytes.Length)
    } finally {
      $stream.Dispose()
    }
    return @{ Acquired = $true; Archive = $archive }
  } finally {
    if ($ownsMutex) { $mutex.ReleaseMutex() }
    $mutex.Dispose()
  }
}
