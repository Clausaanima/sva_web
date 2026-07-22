# Restart SVA local dev services after code changes.
# Usage: .\scripts\dev-restart.ps1 [-Frontend] [-Backend] [-CleanNext]
param(
    [switch]$Frontend = $true,
    [switch]$Backend = $true,
    [switch]$CleanNext = $true,
    [switch]$SyncWatcher = $true
)

$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent

function Get-PidsOnPort {
    param([int]$Port)
    $pattern = ":$Port\s"
    @(netstat -ano | Select-String $pattern | ForEach-Object {
        if ($_.Line -match '\s+(\d+)\s*$') { [int]$matches[1] }
    } | Where-Object { $_ -gt 0 } | Sort-Object -Unique)
}

function Stop-AllOnPort {
    param([int]$Port)
    for ($i = 0; $i -lt 12; $i++) {
        $pids = Get-PidsOnPort -Port $Port
        if ($pids.Count -eq 0) {
            return
        }
        foreach ($procId in $pids) {
            Write-Host "Stopping PID $procId on port $Port"
            Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
            cmd /c "taskkill /F /PID $procId 2>nul" | Out-Null
        }
        Start-Sleep -Milliseconds 800
    }
    $left = Get-PidsOnPort -Port $Port
    if ($left.Count -gt 0) {
        Write-Warning "Port $Port still in use (PIDs: $($left -join ', '))"
    }
}

if ($Backend) {
    Get-CimInstance Win32_Process -Filter "Name='python.exe'" -ErrorAction SilentlyContinue |
        Where-Object {
            $_.CommandLine -like '*webSva*uvicorn*' -or
            $_.CommandLine -like '*app.main:app*' -or
            $_.CommandLine -like '*run_sync_1c_file_watcher.py*' -or
            $_.CommandLine -like '*sync-1c-file-watcher.py*' -or
            $_.CommandLine -like '*sync-1c-order-responses.py*' -or
            $_.CommandLine -like '*spawn_main*' -or
            $_.CommandLine -like '*multiprocessing-fork*'
        } |
        ForEach-Object {
            Write-Host "Stopping Python PID $($_.ProcessId)"
            Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
            cmd /c "taskkill /F /PID $($_.ProcessId) 2>nul" | Out-Null
        }
    Stop-AllOnPort -Port 8000
    Start-Sleep -Seconds 1
}

if ($Frontend) {
    Stop-AllOnPort -Port 3000
    if ($CleanNext) {
        $nextDir = Join-Path $root "site\frontend\.next"
        if (Test-Path $nextDir) {
            Remove-Item -Recurse -Force $nextDir
            Write-Host "Removed site/frontend/.next"
        }
    }
}

Start-Sleep -Seconds 1

function Test-TcpPortOpen {
    param([string]$HostName = "127.0.0.1", [int]$Port)
    try {
        $client = [System.Net.Sockets.TcpClient]::new()
        $connect = $client.BeginConnect($HostName, $Port, $null, $null)
        if (-not $connect.AsyncWaitHandle.WaitOne(2000)) {
            $client.Close()
            return $false
        }
        $client.EndConnect($connect)
        $client.Close()
        return $true
    } catch {
        return $false
    }
}

function Get-DatabasePortFromEnv {
    param([string]$EnvPath)
    if (-not (Test-Path $EnvPath)) { return 5433 }
    $line = Get-Content $EnvPath | Where-Object { $_ -match '^DATABASE_URL=' } | Select-Object -First 1
    if ($line -match '@[^:]+:(\d+)/') { return [int]$matches[1] }
    return 5433
}

if ($Backend) {
    $backendDir = Join-Path $root "site\backend"
    $envFile = Join-Path $backendDir ".env"
    $dbPort = Get-DatabasePortFromEnv -EnvPath $envFile
    if (-not (Test-TcpPortOpen -Port $dbPort)) {
        Write-Warning @"
PostgreSQL on port $dbPort is not reachable. API will hang or return errors.
Start PostgreSQL 16:  services.msc -> postgresql-x64-16 -> Start
Or:  Start-Service postgresql-x64-16   (Administrator)
See project/database/LOCAL_DATABASES.md
"@
    }
    $uvicorn = Join-Path $backendDir ".venv\Scripts\uvicorn.exe"
    $python = Join-Path $backendDir ".venv\Scripts\python.exe"
    if (-not (Test-Path $uvicorn)) {
        Write-Warning "Backend venv not found: $uvicorn"
    } else {
        Write-Host "Starting backend http://127.0.0.1:8000 (no --reload, single process)"
        Start-Process -FilePath $uvicorn -ArgumentList @(
            "app.main:app", "--host", "127.0.0.1", "--port", "8000"
        ) -WorkingDirectory $backendDir -WindowStyle Hidden

        Start-Sleep -Seconds 6
        $check = & $python -c @"
import httpx
r = httpx.get('http://127.0.0.1:8000/api/v1/meta/catalog/filters',
    params={'scope':'in_stock'}, headers={'X-Request-ID':'dev-restart-check'},
    timeout=5, trust_env=False)
print(r.status_code, len(r.json().get('categories',[])))
"@
        Write-Host "Backend check meta/catalog/filters: $check"
        if ($check -notmatch '^200 ') {
            Write-Warning "Backend may be stale. Stop port 8000 manually and run uvicorn from site/backend."
        }
    }
}

if ($Frontend) {
    $frontendDir = Join-Path $root "site\frontend"
    Write-Host "Starting frontend http://127.0.0.1:3000"
    Start-Process -FilePath "cmd.exe" -ArgumentList @(
        "/c", "npm run dev"
    ) -WorkingDirectory $frontendDir -WindowStyle Minimized
}

if ($SyncWatcher) {
    $backendPython = Join-Path $root "site\backend\.venv\Scripts\python.exe"
    $syncScript = Join-Path $root "site\backend\scripts\run_sync_1c_file_watcher.py"
    if (-not (Test-Path $backendPython)) {
        Write-Warning "Sync watcher python not found: $backendPython"
    } elseif (-not (Test-Path $syncScript)) {
        Write-Warning "Sync watcher script not found: $syncScript"
    } else {
        Write-Host "Starting 1C file queue watcher (to_postgresql + incoming -> PostgreSQL)"
        Start-Process -FilePath $backendPython -ArgumentList @(
            $syncScript, "--watch"
        ) -WorkingDirectory (Join-Path $root "site\backend") -WindowStyle Hidden
    }
}

Write-Host ""
Write-Host "Done. Frontend: http://127.0.0.1:3000  Backend: http://127.0.0.1:8000/docs"
Write-Host "Filters API: http://127.0.0.1:8000/api/v1/meta/catalog/filters?scope=in_stock"
