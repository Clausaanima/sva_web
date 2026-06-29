# Run as Administrator. Resets password for role postgres on PostgreSQL 16 (port 5433).

$ErrorActionPreference = "Stop"
$newPassword = "SvaPostgres_2026!"
$serviceName = "postgresql-x64-16"
$dataDir = "C:\Program Files\PostgreSQL\16\data"
$hbaPath = "$dataDir\pg_hba.conf"
$psql = "C:\Program Files\PostgreSQL\16\bin\psql.exe"
$createdb = "C:\Program Files\PostgreSQL\16\bin\createdb.exe"
$envFile = "c:\webSva\site\backend\.env"
$bakPath = "c:\webSva\project\database\pg_hba_16.conf.bak"

$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Host "Re-launching as Administrator (confirm UAC)..." -ForegroundColor Yellow
    Start-Process powershell -Verb RunAs -Wait -ArgumentList @(
        '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', $PSCommandPath
    )
    exit $LASTEXITCODE
}

if (-not (Test-Path $bakPath)) {
    Copy-Item $hbaPath $bakPath -Force
}

$original = [System.IO.File]::ReadAllText($bakPath)
$trust = $original `
    -replace '(?m)^host\s+all\s+all\s+127\.0\.0\.1/32\s+scram-sha-256\s*$', 'host    all             all             127.0.0.1/32            trust' `
    -replace '(?m)^host\s+all\s+all\s+::1/128\s+scram-sha-256\s*$', 'host    all             all             ::1/128                 trust' `
    -replace '(?m)^local\s+all\s+all\s+scram-sha-256\s*$', 'local   all             all                                     trust'

Stop-Service $serviceName -Force
Start-Sleep -Seconds 2
[System.IO.File]::WriteAllText($hbaPath, $trust, [System.Text.UTF8Encoding]::new($false))
Start-Service $serviceName
Start-Sleep -Seconds 4

& $psql -h 127.0.0.1 -p 5433 -U postgres -d postgres -c "ALTER USER postgres WITH PASSWORD '$newPassword';"
if ($LASTEXITCODE -ne 0) { throw "ALTER USER failed" }

[System.IO.File]::WriteAllText($hbaPath, $original, [System.Text.UTF8Encoding]::new($false))
Restart-Service $serviceName -Force
Start-Sleep -Seconds 3

$env:PGPASSWORD = $newPassword
& $psql -h 127.0.0.1 -p 5433 -U postgres -d postgres -c "SELECT current_user;" | Out-Null
if ($LASTEXITCODE -ne 0) { throw "Password verify failed" }

$dbExists = (& $psql -h 127.0.0.1 -p 5433 -U postgres -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='sva'").Trim()
if ($dbExists -ne "1") {
    & $createdb -h 127.0.0.1 -p 5433 -U postgres sva
}

$null = New-Item -ItemType Directory -Force -Path (Split-Path $envFile)
"DATABASE_URL=postgresql+psycopg://postgres:${newPassword}@127.0.0.1:5433/sva" | Set-Content $envFile -Encoding UTF8

Write-Host ""
Write-Host "SUCCESS - PostgreSQL 16" -ForegroundColor Green
Write-Host "pgAdmin: Host 127.0.0.1, Port 5433, Username postgres"
Write-Host "Password: $newPassword"
Write-Host "Database: sva"
Write-Host "File: $envFile"
Write-Host ""
Write-Host "Note: PostgreSQL 17 (port 5432) has NO postgres role - use port 5433 for SVA." -ForegroundColor Yellow
