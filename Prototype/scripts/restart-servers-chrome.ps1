$ErrorActionPreference = "SilentlyContinue"
$Root = Split-Path -Parent $PSScriptRoot

function Stop-Port([int]$Port) {
  $pids = @{}
  Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue | ForEach-Object {
    if ($_.OwningProcess -and $_.OwningProcess -ne 0) { $pids[$_.OwningProcess] = $true }
  }
  foreach ($procId in $pids.Keys) {
    try {
      Stop-Process -Id $procId -Force -ErrorAction Stop
      Write-Host "Stopped PID $procId (port $Port)" -ForegroundColor Yellow
    } catch {
      Write-Host "Could not stop PID $procId : $_" -ForegroundColor DarkYellow
    }
  }
}

function Port-Free([int]$Port) {
  return -not (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)
}

Write-Host "Stopping API (4000) and UI (5173)..." -ForegroundColor Cyan
Stop-Port 4000
Stop-Port 5173
Start-Sleep -Seconds 2

$deadline = (Get-Date).AddSeconds(20)
while (-not ((Port-Free 4000) -and (Port-Free 5173))) {
  if ((Get-Date) -gt $deadline) { break }
  Stop-Port 4000
  Stop-Port 5173
  Start-Sleep -Milliseconds 500
}

Start-Process powershell -WindowStyle Minimized -ArgumentList @(
  "-NoExit", "-NoProfile", "-Command",
  "Set-Location `"$Root\backend`"; node src/server.js"
)
Write-Host "Started backend (new window)." -ForegroundColor Green

Start-Process powershell -WindowStyle Minimized -ArgumentList @(
  "-NoExit", "-NoProfile", "-Command",
  "Set-Location `"$Root\frontend`"; npm run dev"
)
Write-Host "Started frontend (new window)." -ForegroundColor Green

Start-Sleep -Seconds 12

$Chrome = "$env:ProgramFiles\Google\Chrome\Application\chrome.exe"
$Url = "http://localhost:5173"
if (Test-Path $Chrome) {
  Start-Process $Chrome $Url
} else {
  Start-Process $Url
}

Write-Host "Opened $Url in Chrome (or default browser)." -ForegroundColor Green
Write-Host "API: http://localhost:4000" -ForegroundColor Cyan
