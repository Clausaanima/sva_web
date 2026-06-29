# Проверка доступных СУБД на локальной машине
# Использование:
#   $env:PGPASSWORD = "ваш_пароль_postgres"
#   .\test-connections.ps1

$ErrorActionPreference = "Continue"

Write-Host "=== SQL Server (Windows auth) ===" -ForegroundColor Cyan
try {
    $dbs = sqlcmd -S localhost -E -Q "SET NOCOUNT ON; SELECT name FROM sys.databases ORDER BY name" -W -h-1 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "OK. Databases:" -ForegroundColor Green
        $dbs | Where-Object { $_ -and $_ -notmatch "^\(" -and $_ -notmatch "rows" } | ForEach-Object { Write-Host "  - $_" }
    } else {
        Write-Host "FAIL: $dbs" -ForegroundColor Red
    }
} catch {
    Write-Host "FAIL: $_" -ForegroundColor Red
}

Write-Host ""
Write-Host "=== PostgreSQL ===" -ForegroundColor Cyan

if (-not $env:PGPASSWORD) {
    Write-Host "Set password: `$env:PGPASSWORD = '...'  (same as pgAdmin for user postgres)" -ForegroundColor Yellow
}

$instances = @(
    @{ Name = "PostgreSQL 17"; Port = 5432; Psql = "C:\Program Files\PostgreSQL\17\bin\psql.exe" },
    @{ Name = "PostgreSQL 16"; Port = 5433; Psql = "C:\Program Files\PostgreSQL\16\bin\psql.exe" }
)

foreach ($pg in $instances) {
    Write-Host ""
    Write-Host "--- $($pg.Name) :$($pg.Port) ---" -ForegroundColor White
    if (-not (Test-Path $pg.Psql)) {
        Write-Host "  psql not found: $($pg.Psql)" -ForegroundColor Red
        continue
    }
    if (-not $env:PGPASSWORD) {
        Write-Host "  skipped (no PGPASSWORD)" -ForegroundColor Yellow
        continue
    }
    $out = & $pg.Psql -h 127.0.0.1 -p $pg.Port -U postgres -d postgres -c "\l" 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "  OK" -ForegroundColor Green
        $out | Select-Object -First 15
    } else {
        Write-Host "  FAIL: $($out | Select-Object -First 2)" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "SVA: create database sva and set DATABASE_URL in site/backend/.env" -ForegroundColor Cyan
