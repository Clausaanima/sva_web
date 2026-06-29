# SVA Web — restore PostgreSQL database from pg_dump custom format (.dump).
# Usage:
#   .\project\database\scripts\restore-sva-db.ps1 -DumpFile project\database\backups\sva_20260628_120000.dump
#   .\project\database\scripts\restore-sva-db.ps1 -DumpFile ... -MediaArchive ...\sva_20260628_120000-media.zip
param(
    [Parameter(Mandatory = $true)]
    [string]$DumpFile,
    [string]$EnvFile = "",
    [string]$MediaArchive = "",
    [switch]$DropExisting = $false
)

$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path

if (-not $EnvFile) {
    $EnvFile = Join-Path $root "site\backend\.env"
}
if (-not (Test-Path $DumpFile)) {
    throw "Dump file not found: $DumpFile"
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
    throw "Cannot parse DATABASE_URL from $EnvFile"
}

function Find-PgTool {
    param([string]$Name)
    $candidates = @(
        "C:\Program Files\PostgreSQL\16\bin\$Name.exe",
        "C:\Program Files\PostgreSQL\17\bin\$Name.exe"
    )
    foreach ($path in $candidates) {
        if (Test-Path $path) { return $path }
    }
    $cmd = Get-Command $Name -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    throw "$Name not found. Install PostgreSQL 16+ client tools."
}

$dbLine = Get-Content $EnvFile | Where-Object { $_ -match '^DATABASE_URL=' } | Select-Object -First 1
$dbUrl = $dbLine -replace '^DATABASE_URL=', ''
$db = Parse-DatabaseUrl -Url $dbUrl

$psql = Find-PgTool -Name "psql"
$pgRestore = Find-PgTool -Name "pg_restore"
$createdb = Find-PgTool -Name "createdb"
$dropdb = Find-PgTool -Name "dropdb"

$env:PGPASSWORD = $db.Password

$dbExists = (& $psql -h $db.Host -p $db.Port -U $db.User -d postgres -tAc `
    "SELECT 1 FROM pg_database WHERE datname='$($db.Database)'").Trim()

if ($dbExists -eq "1" -and $DropExisting) {
    Write-Host "Dropping database '$($db.Database)' ..."
    & $dropdb -h $db.Host -p $db.Port -U $db.User $db.Database
    $dbExists = ""
}

if ($dbExists -ne "1") {
    Write-Host "Creating database '$($db.Database)' ..."
    & $createdb -h $db.Host -p $db.Port -U $db.User $db.Database
}

Write-Host "Restoring from $DumpFile ..."
& $pgRestore `
    -h $db.Host `
    -p $db.Port `
    -U $db.User `
    -d $db.Database `
    --no-owner `
    --no-acl `
    --clean `
    --if-exists `
    $DumpFile

if ($LASTEXITCODE -ne 0) {
    Write-Warning "pg_restore exit code $LASTEXITCODE (often harmless for --clean on empty DB)."
}

if ($MediaArchive -and (Test-Path $MediaArchive)) {
    $publicDir = Join-Path $root "site\frontend\public"
    Write-Host "Extracting media to $publicDir ..."
    Expand-Archive -Path $MediaArchive -DestinationPath $publicDir -Force
}

Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue

Write-Host ""
Write-Host "Restore finished. Next:" -ForegroundColor Green
Write-Host "  1. cd site/backend; .\.venv\Scripts\activate; python -m alembic current"
Write-Host "  2. npm run dev:restart   (from repo root)"
Write-Host "  3. Open http://127.0.0.1:3000"
