# SENTINEL-X Startup Script (PowerShell)
# Detects LAN IP, exports REDLAB_ALLOWED_ORIGINS, starts backend and REDLAB servers

param (
    [switch]$Dev
)

$ErrorActionPreference = "Stop"
$root = Resolve-Path (Join-Path $PSScriptRoot "..")
Set-Location $root

# 0. Check MongoDB Service
$mongoConn = Test-NetConnection -ComputerName 127.0.0.1 -Port 27017 -WarningAction SilentlyContinue
if (-not $mongoConn.TcpTestSucceeded) {
    Write-Host "[*] MongoDB port 27017 not responding. Attempting to start MongoDB service..." -ForegroundColor Yellow
    Start-Service MongoDB -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 2
    $mongoConn = Test-NetConnection -ComputerName 127.0.0.1 -Port 27017 -WarningAction SilentlyContinue
    if (-not $mongoConn.TcpTestSucceeded) {
        Write-Host "[!] Warning: MongoDB is not running on 127.0.0.1:27017. Please ensure MongoDB is started." -ForegroundColor Red
    } else {
        Write-Host "[+] MongoDB service started successfully." -ForegroundColor Green
    }
} else {
    Write-Host "[+] Local MongoDB active on port 27017" -ForegroundColor Green
}

# 1. Clear any dangling listeners on ports 8000 and 9000
foreach ($port in @(8000, 9000)) {
    $existing = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue
    if ($existing) {
        foreach ($p in $existing) {
            if ($p.OwningProcess -gt 0) {
                Stop-Process -Id $p.OwningProcess -Force -ErrorAction SilentlyContinue
            }
        }
    }
}

# 2. Resolve LAN IP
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
Write-Host "Access Endpoints:" -ForegroundColor Green
Write-Host "  -> Defense Center Console:  http://127.0.0.1:8000"
Write-Host "  -> REDLAB Attack Simulator:  http://127.0.0.1:9000"
Write-Host "  -> Mobile Phone Access:      http://$($lanIp):9000"
Write-Host "  -> API Health / Docs:        http://127.0.0.1:8000/api/health"
Write-Host "==========================================================" -ForegroundColor Cyan

# 3. Ensure Python environment & dependencies
$python = "$root\backend\venv\Scripts\python.exe"
if (-not (Test-Path $python)) {
    Write-Host "[*] Creating Python virtual environment..."
    python -m venv "$root\backend\venv"
    & "$root\backend\venv\Scripts\pip.exe" install -r "$root\backend\requirements.txt"
}

# 4. Build frontends if dist folders missing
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

# 5. Start REDLAB Server on 9000 in background
$redlabJob = Start-Process -FilePath $python -ArgumentList "$root\backend\redlab_server.py" -PassThru -NoNewWindow

# 6. Launch Uvicorn API on 8000 (serves Defense Center + Decoys + API)
try {
    & $python -m uvicorn app.main:app --app-dir "$root\backend" --host 0.0.0.0 --port 8000 --no-proxy-headers
} finally {
    if ($redlabJob -and -not $redlabJob.HasExited) {
        Stop-Process -Id $redlabJob.Id -Force
    }
}
