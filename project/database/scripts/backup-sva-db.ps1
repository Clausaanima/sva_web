# SVA Web — backup PostgreSQL database (+ optional public media).
# Usage:
#   .\project\database\scripts\backup-sva-db.ps1
#   .\project\database\scripts\backup-sva-db.ps1 -IncludeSql
#   .\project\database\scripts\backup-sva-db.ps1 -OutputDir D:\backups\sva
param(
    [string]$EnvFile = "",
    [string]$OutputDir = "",
    [switch]$IncludeSql = $false,
    [switch]$IncludeMedia = $true
)

$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path

if (-not $EnvFile) {
    $EnvFile = Join-Path $root "site\backend\.env"
}
if (-not $OutputDir) {
    $OutputDir = Join-Path $root "project\database\backups"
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
    param([string]$Name, [int]$PreferredPort)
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

if (-not (Test-Path $EnvFile)) {
    throw "Env file not found: $EnvFile. Copy site/backend/.env.example to site/backend/.env"
}

$dbLine = Get-Content $EnvFile | Where-Object { $_ -match '^DATABASE_URL=' } | Select-Object -First 1
if (-not $dbLine) {
    throw "DATABASE_URL is missing in $EnvFile"
}
$dbUrl = $dbLine -replace '^DATABASE_URL=', ''
$db = Parse-DatabaseUrl -Url $dbUrl

New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null
$stamp = Get-Date -Format "yyyyMMdd_HHmmss"
$baseName = "sva_${stamp}"
$dumpPath = Join-Path $OutputDir "$baseName.dump"
$sqlPath = Join-Path $OutputDir "$baseName.sql"
$manifestPath = Join-Path $OutputDir "$baseName.manifest.json"
$mediaPath = Join-Path $OutputDir "$baseName-media.zip"

$pgDump = Find-PgTool -Name "pg_dump" -PreferredPort $db.Port
$env:PGPASSWORD = $db.Password

Write-Host "Backing up database '$($db.Database)' on $($db.Host):$($db.Port) ..."
& $pgDump `
    -h $db.Host `
    -p $db.Port `
    -U $db.User `
    -d $db.Database `
    -Fc `
    --no-owner `
    --no-acl `
    -f $dumpPath

if ($LASTEXITCODE -ne 0) {
    throw "pg_dump failed with exit code $LASTEXITCODE"
}

if ($IncludeSql) {
    Write-Host "Writing plain SQL copy ..."
    & $pgDump `
        -h $db.Host `
        -p $db.Port `
        -U $db.User `
        -d $db.Database `
        --no-owner `
        --no-acl `
        -f $sqlPath
    if ($LASTEXITCODE -ne 0) {
        throw "pg_dump (SQL) failed with exit code $LASTEXITCODE"
    }
}

$alembicHead = $null
$backendDir = Join-Path $root "site\backend"
$python = Join-Path $backendDir ".venv\Scripts\python.exe"
if (Test-Path $python) {
    Push-Location $backendDir
    try {
        $alembicOut = cmd /c "`"$python`" -m alembic current 2>nul"
        if ($alembicOut) {
            $alembicHead = ($alembicOut -split "`r?`n" | Where-Object { $_.Trim() } | Select-Object -Last 1).Trim()
        }
    } finally {
        Pop-Location
    }
}

$mediaIncluded = $false
if ($IncludeMedia) {
    $catalogDir = Join-Path $root "site\frontend\public\catalog"
    $seasonalityDir = Join-Path $root "site\frontend\public\seasonality"
    $paths = @()
    if (Test-Path $catalogDir) { $paths += $catalogDir }
    if (Test-Path $seasonalityDir) { $paths += $seasonalityDir }
    if ($paths.Count -gt 0) {
        Write-Host "Archiving public media ..."
        Compress-Archive -Path $paths -DestinationPath $mediaPath -Force
        $mediaIncluded = $true
    }
}

$manifest = [ordered]@{
    created_at = (Get-Date).ToString("o")
    database = $db.Database
    host = $db.Host
    port = $db.Port
    dump_file = (Split-Path $dumpPath -Leaf)
    sql_file = if ($IncludeSql) { (Split-Path $sqlPath -Leaf) } else { $null }
    media_archive = if ($mediaIncluded) { (Split-Path $mediaPath -Leaf) } else { $null }
    alembic_head = $alembicHead
    pg_dump = $pgDump
    notes = "Restore: project/database/scripts/restore-sva-db.ps1; setup: documentation/04_operations/21_local_setup_new_machine.md"
}
$manifest | ConvertTo-Json -Depth 4 | Set-Content -Path $manifestPath -Encoding UTF8

Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue

Write-Host ""
Write-Host "Backup complete:" -ForegroundColor Green
Write-Host "  $dumpPath"
if ($IncludeSql) { Write-Host "  $sqlPath" }
if ($mediaIncluded) { Write-Host "  $mediaPath" }
Write-Host "  $manifestPath"
