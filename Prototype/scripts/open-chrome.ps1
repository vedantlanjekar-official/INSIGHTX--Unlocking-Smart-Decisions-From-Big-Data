$ErrorActionPreference = "SilentlyContinue"
# Repo root = parent of scripts/
$Root = Split-Path -Parent $PSScriptRoot

function Test-Port($port) {
  return [bool](Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue)
}

if (-not (Test-Port 4000)) {
  Start-Process powershell -WindowStyle Minimized -ArgumentList @(
    "-NoExit", "-NoProfile", "-Command",
    "Set-Location `"$Root\backend`"; node src/server.js"
  )
}

if (-not (Test-Port 5173)) {
  Start-Process powershell -WindowStyle Minimized -ArgumentList @(
    "-NoExit", "-NoProfile", "-Command",
    "Set-Location `"$Root\frontend`"; npm run dev"
  )
}

Start-Sleep -Seconds 8

$Chrome = "$env:ProgramFiles\Google\Chrome\Application\chrome.exe"
$Url = "http://localhost:5173"
if (Test-Path $Chrome) {
  Start-Process $Chrome $Url
} else {
  Start-Process $Url
}

Write-Host "Opened $Url in Chrome (or default browser if Chrome not found)." -ForegroundColor Green
Write-Host "API: http://localhost:4000" -ForegroundColor Cyan
