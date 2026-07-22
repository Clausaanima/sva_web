# Импорт локальной БД SVA (PG 5433) в Yandex Managed PostgreSQL через SSH-туннель :15432.
# Alembic на Managed PG падает на CREATE ROLE (нет CREATEROLE) — используйте pg_dump/pg_restore.
#
# Предусловия:
#   1. Туннель: .\scripts\ssh-yandex-pg-tunnel.ps1
#   2. site/backend/.env → DATABASE_URL на 127.0.0.1:15432 (postgres-admin)
#   3. Локальная БД на 127.0.0.1:5433 заполнена (alembic head)
#
# Usage:
#   .\scripts\yandex-pg-import-from-local.ps1
#   .\scripts\yandex-pg-import-from-local.ps1 -SkipDump   # только restore из последнего dump

param(
    [switch]$SkipDump = $false,
    [string]$LocalPassword = "SvaPostgres_2026!",
    [string]$DumpFile = ""
)

$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$backupDir = Join-Path $root "project\database\backups"
$envFile = Join-Path $root "site\backend\.env"

function Find-PgTool {
    param([string]$Name)
    foreach ($path in @(
        "C:\Program Files\PostgreSQL\16\bin\$Name.exe",
        "C:\Program Files\PostgreSQL\17\bin\$Name.exe"
    )) {
        if (Test-Path $path) { return $path }
    }
    throw "$Name not found"
}

function Parse-DatabaseUrl {
    param([string]$Url)
    if ($Url -match '^postgresql\+psycopg://([^:]+):([^@]+)@([^:/]+):(\d+)/([^?]+)') {
        return @{
            User = $matches[1]
            Password = [uri]::UnescapeDataString($matches[2])
            Host = $matches[3]
            Port = [int]$matches[4]
            Database = $matches[5]
        }
    }
    throw "Cannot parse DATABASE_URL in $envFile"
}

if (-not (Test-Path $envFile)) { throw "Missing $envFile" }
$dbLine = Get-Content $envFile | Where-Object { $_ -match '^DATABASE_URL=' } | Select-Object -First 1
$cloud = Parse-DatabaseUrl -Url ($dbLine -replace '^DATABASE_URL=', '')

if ($cloud.Host -ne "127.0.0.1" -or $cloud.Port -ne 15432) {
    throw "DATABASE_URL must point to tunnel 127.0.0.1:15432 before import"
}

New-Item -ItemType Directory -Force -Path $backupDir | Out-Null
if (-not $DumpFile) {
    $DumpFile = Join-Path $backupDir "sva_yandex_import.dump"
}

$pgDump = Find-PgTool "pg_dump"
$pgRestore = Find-PgTool "pg_restore"

if (-not $SkipDump) {
    Write-Host "Dumping local sva from 127.0.0.1:5433 ..."
    $env:PGPASSWORD = $LocalPassword
    & $pgDump -h 127.0.0.1 -p 5433 -U postgres -d sva -Fc --no-owner --no-acl -f $DumpFile
    if ($LASTEXITCODE -ne 0) { throw "pg_dump failed: $LASTEXITCODE" }
}

if (-not (Test-Path $DumpFile)) { throw "Dump not found: $DumpFile" }

Write-Host "Restoring to cloud $($cloud.Host):$($cloud.Port) as $($cloud.User) ..."
$env:PGPASSWORD = $cloud.Password
& $pgRestore `
    -h $cloud.Host `
    -p $cloud.Port `
    -U $cloud.User `
    -d $cloud.Database `
    --no-owner `
    --no-acl `
    --clean `
    --if-exists `
    $DumpFile

$restoreExit = $LASTEXITCODE
if ($restoreExit -ne 0) {
    Write-Host "pg_restore exit code $restoreExit (often pg_trgm on Managed PG - see below)" -ForegroundColor Yellow
}

$psql = Find-PgTool "psql"
$tableCount = (& $psql -h $cloud.Host -p $cloud.Port -U $cloud.User -d $cloud.Database -tAc `
    "SELECT count(1) FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE'").Trim()
Write-Host "Cloud tables: $tableCount"

$trgm = (& $psql -h $cloud.Host -p $cloud.Port -U $cloud.User -d $cloud.Database -tAc `
    "SELECT 1 FROM pg_extension WHERE extname='pg_trgm'").Trim()
if ($trgm -ne "1") {
    Write-Host ""
    Write-Host "pg_trgm is not enabled. In Yandex Console:" -ForegroundColor Yellow
    Write-Host "  Managed PostgreSQL -> sva-prod-pg -> Databases -> sva -> Extensions -> pg_trgm"
    Write-Host "  Or CLI: yc managed-postgresql database update sva --cluster-name sva-prod-pg --extensions pg_trgm"
    Write-Host "Then run: .\scripts\yandex-pg-postimport-trgm.ps1"
} else {
  Write-Host "Creating trigram index ..."
  & $psql -h $cloud.Host -p $cloud.Port -U $cloud.User -d $cloud.Database -v ON_ERROR_STOP=1 -c `
    "CREATE INDEX IF NOT EXISTS idx_products_name_trgm ON products USING gin (name gin_trgm_ops);"
}

Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue

Write-Host ""
Write-Host "Next:" -ForegroundColor Green
Write-Host "  1. DATABASE_API_URL = same as DATABASE_URL in site/backend/.env"
Write-Host "  2. npm run dev:restart"
Write-Host "  3. http://127.0.0.1:8000/api/v1/meta/catalog/filters"
