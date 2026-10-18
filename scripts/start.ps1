# SENTINEL-X Startup Script (PowerShell)
# Detects LAN IP, exports REDLAB_ALLOWED_ORIGINS, starts backend and REDLAB servers

param (
    [switch]$Dev
)

$ErrorActionPreference = "Stop"
$root = Resolve-Path (Join-Path $PSScriptRoot "..")
Set-Location $root

# 1. Resolve LAN IP
if ($env:LAN_IP) {
    $lanIp = $env:LAN_IP
} else {
    $candidate = Get-NetIPAddress -AddressFamily IPv4 -InterfaceAlias "Wi-Fi*", "Ethernet*" -ErrorAction SilentlyContinue |
        Where-Object { $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" } |
        Select-Object -First 1
    if ($candidate) {
        $lanIp = $candidate.IPAddress
    } else {
        $candidateAny = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
            Where-Object { $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" } |
            Select-Object -First 1
        $lanIp = if ($candidateAny) { $candidateAny.IPAddress } else { "127.0.0.1" }
    }
}

$env:LAN_IP = $lanIp
$env:REDLAB_ALLOWED_ORIGINS = "http://127.0.0.1:9000,http://localhost:9000,http://$($lanIp):9000"

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "                SENTINEL-X LAB INITIALIZATION             " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "Detected LAN IP: $lanIp"
Write-Host "Allowed REDLAB Origins: $env:REDLAB_ALLOWED_ORIGINS"
Write-Host ""
Write-Host "URLs:" -ForegroundColor Green
Write-Host "  Defense Center (Local):  http://127.0.0.1:8000"
Write-Host "  Defense Center (Dev):    http://localhost:5173"
Write-Host "  REDLAB Simulator:        http://127.0.0.1:9000"
Write-Host "  REDLAB Mobile/LAN:       http://$($lanIp):9000"
Write-Host "  FastAPI Health/Docs:     http://127.0.0.1:8000/api/health"
Write-Host "==========================================================" -ForegroundColor Cyan

# 2. Build frontends if dist folders missing
if (-not (Test-Path "$root\defense-center\dist")) {
    Write-Host "Building Defense Center frontend..."
    Push-Location "$root\defense-center"
    npm run build
    Pop-Location
}

if (-not (Test-Path "$root\redlab\dist")) {
    Write-Host "Building REDLAB frontend..."
    Push-Location "$root\redlab"
    npm run build
    Pop-Location
}

# 3. Start Backend API (FastAPI via Uvicorn, port 8000, no proxy headers per SPEC §3)
Write-Host "Starting API on port 8000..."
$python = "$root\backend\venv\Scripts\python.exe"
if (-not (Test-Path $python)) {
    $python = "python"
}

# Launch REDLAB Server on 9000 in background
$redlabJob = Start-Process -FilePath $python -ArgumentList "$root\backend\redlab_server.py" -PassThru -NoNewWindow

# Launch Uvicorn API on 8000
try {
    & $python -m uvicorn app.main:app --app-dir "$root\backend" --host 0.0.0.0 --port 8000 --no-proxy-headers
} finally {
    if ($redlabJob -and -not $redlabJob.HasExited) {
        Stop-Process -Id $redlabJob.Id -Force
    }
}
