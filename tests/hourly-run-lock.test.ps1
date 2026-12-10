$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '../scripts/editorial/hourly-run-lock.ps1')

$root = Join-Path ([IO.Path]::GetTempPath()) ("cc18-hourly-test-" + [guid]::NewGuid())
[void][IO.Directory]::CreateDirectory($root)
$lock = Join-Path $root 'run.lock'

function Set-TestLock([string]$line, [int]$age) {
  [IO.File]::WriteAllText($lock, $line)
  [IO.File]::SetLastWriteTimeUtc($lock, [datetime]::UtcNow.AddMinutes(-$age))
}

try {
  $deadProcess = Start-Process -FilePath powershell.exe -ArgumentList '-NoProfile', '-Command', 'exit' -WindowStyle Hidden -PassThru
  $deadProcess.WaitForExit()
  $deadPid = $deadProcess.Id

  $result = Enter-HourlyRunLock -Path $lock -LogPath 'test'
  if (-not $result.Acquired) { throw 'Could not acquire missing lock' }
  if ((Get-Content $lock -TotalCount 1) -ne "PID=$PID") { throw 'Wrong lock owner' }
  Set-TestLock "PID=$PID" 95
  if ((Enter-HourlyRunLock -Path $lock -LogPath 'test').Acquired) { throw 'Took a live lock' }
  Set-TestLock "PID=$deadPid" 89
  if ((Enter-HourlyRunLock -Path $lock -LogPath 'test').Acquired) { throw 'Took a young lock' }
  Set-TestLock 'PID=invalid' 95
  if ((Enter-HourlyRunLock -Path $lock -LogPath 'test').Acquired) { throw 'Took a malformed lock' }
  Set-TestLock "PID=$deadPid" 91
  $result = Enter-HourlyRunLock -Path $lock -LogPath 'test'
  if (-not $result.Acquired -or (Get-Content -LiteralPath $result.Archive -Raw) -ne "PID=$deadPid") {
    throw 'Could not archive and replace the stale lock'
  }
  if ((Enter-HourlyRunLock -Path $lock -LogPath 'test').Acquired) { throw 'Allowed a second acquisition' }
  Write-Output 'Hourly lock tests passed'
} finally {
  Get-ChildItem -LiteralPath $root -File | Remove-Item
  Remove-Item -LiteralPath $root
}
