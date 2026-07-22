# Pull application source from production VM (/opt/sva) into local repo.
# Preserves local-only files: .git, .env*, node_modules, .next, .venv, tunnel config, DB backups.
#
# Usage:
#   .\scripts\pull-prod.ps1
#   .\scripts\pull-prod.ps1 -PullDatabase   # also dump prod PG -> local 127.0.0.1:5433
#   .\scripts\pull-prod.ps1 -DryRun         # pack on prod + list files only

param(
    [string]$VmHost = "111.88.150.244",
    [string]$VmUser = "ubuntu",
    [string]$KeyPath = "$env:USERPROFILE\.ssh\sva_prod_ed25519",
    [string]$RemoteDir = "/opt/sva",
    [switch]$PullDatabase = $false,
    [switch]$DryRun = $false
)

$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$pullId = [guid]::NewGuid().ToString("N").Substring(0, 8)
$remoteArchive = "/tmp/sva-pull-$pullId.tgz"
$localArchive = Join-Path $env:TEMP "sva-pull-$pullId.tgz"
$extractDir = Join-Path $env:TEMP "sva-pull-$pullId"

$sshArgs = @("-i", $KeyPath, "-o", "BatchMode=yes", "-o", "StrictHostKeyChecking=accept-new")

function Invoke-Ssh {
    param([string]$Cmd)
    $prevEap = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    try {
        & ssh @sshArgs "${VmUser}@${VmHost}" $Cmd 2>&1 | ForEach-Object {
            if ($_ -is [System.Management.Automation.ErrorRecord]) { Write-Host $_.ToString() } else { $_ }
        }
        if ($LASTEXITCODE -ne 0) { throw "SSH failed (exit $LASTEXITCODE): $Cmd" }
    } finally {
        $ErrorActionPreference = $prevEap
    }
}

function Invoke-Scp {
    param([string]$Local, [string]$Remote, [switch]$FromRemote)
    if ($FromRemote) {
        & scp @sshArgs "${VmUser}@${VmHost}:${Remote}" $Local
    } else {
        & scp @sshArgs $Local "${VmUser}@${VmHost}:${Remote}"
    }
    if ($LASTEXITCODE -ne 0) { throw "SCP failed (exit $LASTEXITCODE)" }
}

function Find-PgTool {
    param([string]$Name)
    foreach ($path in @(
        "C:\Program Files\PostgreSQL\17\bin\$Name.exe",
        "C:\Program Files\PostgreSQL\16\bin\$Name.exe"
    )) {
        if (Test-Path $path) { return $path }
    }
    throw "$Name not found (install PostgreSQL 16/17 client tools)"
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
    throw "Cannot parse DATABASE_URL"
}

function Backup-LocalPreserveFiles {
    $backupRoot = Join-Path $env:TEMP "sva-pull-preserve-$pullId"
    if (Test-Path $backupRoot) { Remove-Item -Recurse -Force $backupRoot }
    New-Item -ItemType Directory -Force -Path $backupRoot | Out-Null

    $paths = @(
        "site\backend\.env",
        "site\backend\.env.production",
        "scripts\yandex-pg-tunnel.local.ps1"
    )
    foreach ($rel in $paths) {
        $src = Join-Path $root $rel
        if (Test-Path $src) {
            $dest = Join-Path $backupRoot $rel
            New-Item -ItemType Directory -Force -Path (Split-Path $dest -Parent) | Out-Null
            Copy-Item $src $dest -Force
        }
    }
    Get-ChildItem (Join-Path $root "site\backend") -Filter ".env.bak.*" -File -ErrorAction SilentlyContinue |
        ForEach-Object {
            $dest = Join-Path $backupRoot "site\backend\$($_.Name)"
            Copy-Item $_.FullName $dest -Force
        }
    return $backupRoot
}

function Restore-LocalPreserveFiles {
    param([string]$BackupRoot)
    if (-not (Test-Path $BackupRoot)) { return }
    Get-ChildItem $BackupRoot -Recurse -File | ForEach-Object {
        $rel = $_.FullName.Substring($BackupRoot.Length).TrimStart('\', '/')
        $dest = Join-Path $root $rel
        New-Item -ItemType Directory -Force -Path (Split-Path $dest -Parent) | Out-Null
        Copy-Item $_.FullName $dest -Force
        Write-Host "  kept local: $rel" -ForegroundColor DarkGray
    }
}

Write-Host "=== SVA pull from prod ($VmHost) -> $root ===" -ForegroundColor Cyan

if (-not (Test-Path $KeyPath)) { throw "SSH key not found: $KeyPath" }

$remotePack = @"
set -e
cd '$RemoteDir'
tar -czf '$remoteArchive' \
  --exclude='./sva-deploy.tgz' \
  --exclude='./.env.prod' \
  --exclude='./node_modules' \
  --exclude='./site/frontend/node_modules' \
  --exclude='./site/frontend/.next' \
  --exclude='./site/backend/.venv' \
  --exclude='./**/__pycache__' \
  --exclude='./.pytest_cache' \
  --exclude='./integration/1c/exchange' \
  --exclude='./project/database/backups' \
  --exclude='./tmp' \
  .
ls -lh '$remoteArchive'
"@

Write-Host "Packing sources on prod ..."
Invoke-Ssh ($remotePack -replace "`r`n", "`n")

if ($DryRun) {
    Write-Host "Dry run: listing archive contents ..."
    Invoke-Ssh "tar -tzf '$remoteArchive' | head -50"
    Invoke-Ssh "rm -f '$remoteArchive'"
    exit 0
}

Write-Host "Downloading archive ..."
if (Test-Path $localArchive) { Remove-Item $localArchive -Force }
Invoke-Scp -Local $localArchive -Remote $remoteArchive -FromRemote
Invoke-Ssh "rm -f '$remoteArchive'"

if (Test-Path $extractDir) { Remove-Item -Recurse -Force $extractDir }
New-Item -ItemType Directory -Force -Path $extractDir | Out-Null
Write-Host "Extracting to $extractDir ..."
& tar -xzf $localArchive -C $extractDir
if ($LASTEXITCODE -ne 0) { throw "tar extract failed" }

$preserveBackup = Backup-LocalPreserveFiles
Write-Host "Merging into local repo (preserving .git, deps, env) ..."

$robocopyArgs = @(
    $extractDir,
    $root,
    "/E",
    "/NFL", "/NDL", "/NJH", "/NJS", "/nc", "/ns", "/np",
    "/XD", ".git", "node_modules", ".next", ".venv", "__pycache__", ".pytest_cache",
    "exchange", "backups", "tmp",
    "/XF", ".env", ".env.prod", ".env.production", ".env.local", ".env.staging"
)
$rc = & robocopy @robocopyArgs
# robocopy exit 0-7 = success
if ($rc -ge 8) { throw "robocopy failed with exit $rc" }

Restore-LocalPreserveFiles -BackupRoot $preserveBackup
Remove-Item $preserveBackup -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item $localArchive, $extractDir -Recurse -Force -ErrorAction SilentlyContinue

Write-Host "Source sync complete." -ForegroundColor Green

if ($PullDatabase) {
    Write-Host ""
    Write-Host "=== Pulling production database to local 127.0.0.1:5433 ===" -ForegroundColor Cyan

    $prodEnv = Join-Path $root "site\backend\.env.production"
    if (-not (Test-Path $prodEnv)) { throw "Missing $prodEnv for prod DB credentials" }
    $prodLine = Get-Content $prodEnv | Where-Object { $_ -match '^DATABASE_URL=' } | Select-Object -First 1
    $cloud = Parse-DatabaseUrl -Url (($prodLine -replace '^DATABASE_URL=', '').Trim())

    $tunnelPort = 15432
    $tunnelUp = $false
    try {
        $client = [System.Net.Sockets.TcpClient]::new()
        $connect = $client.BeginConnect("127.0.0.1", $tunnelPort, $null, $null)
        if ($connect.AsyncWaitHandle.WaitOne(1500)) {
            $client.EndConnect($connect)
            $tunnelUp = $true
        }
        $client.Close()
    } catch { $tunnelUp = $false }

    if (-not $tunnelUp) {
        throw @"
SSH tunnel to prod PostgreSQL is not running on 127.0.0.1:$tunnelPort.
Start in another terminal: .\scripts\ssh-yandex-pg-tunnel.ps1
Then re-run: .\scripts\pull-prod.ps1 -PullDatabase
"@
    }

    $pgDump = Find-PgTool "pg_dump"
    $pgRestore = Find-PgTool "pg_restore"
  $psql = Find-PgTool "psql"

    $localPassword = "SvaPostgres_2026!"
    $localLine = Get-Content (Join-Path $root "site\backend\.env") | Where-Object { $_ -match '^DATABASE_URL=' } | Select-Object -First 1
    if ($localLine -match '@127\.0\.0\.1:(\d+)/') {
        $localPort = [int]$matches[1]
    } else {
        $localPort = 5433
    }

    $dumpFile = Join-Path $env:TEMP "sva-prod-pull-$pullId.dump"
    Write-Host "Dumping prod via tunnel 127.0.0.1:$tunnelPort ..."
    $env:PGPASSWORD = $cloud.Password
    & $pgDump -h 127.0.0.1 -p $tunnelPort -U $cloud.User -d $cloud.Database -Fc --no-owner --no-acl -f $dumpFile
    if ($LASTEXITCODE -ne 0) { throw "pg_dump from prod failed" }

    Write-Host "Recreating local database on 127.0.0.1:$localPort ..."
    $env:PGPASSWORD = $localPassword
    & $psql -h 127.0.0.1 -p $localPort -U postgres -d postgres -v ON_ERROR_STOP=1 -c @"
SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = 'sva' AND pid <> pg_backend_pid();
DROP DATABASE IF EXISTS sva;
CREATE DATABASE sva;
"@ | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "failed to recreate local sva database" }

    Write-Host "Restoring to local ..."
    & $pgRestore -h 127.0.0.1 -p $localPort -U postgres -d sva --no-owner --no-acl --clean --if-exists $dumpFile 2>&1 | Out-Null
    # pg_restore often exits 1 for extension warnings on managed PG dumps
    $tableCount = & $psql -h 127.0.0.1 -p $localPort -U postgres -d sva -tAc "SELECT count(*) FROM information_schema.tables WHERE table_schema='public'"
    if (-not $tableCount -or [int]$tableCount -lt 5) { throw "local restore looks incomplete (tables=$tableCount)" }

    Remove-Item $dumpFile -Force -ErrorAction SilentlyContinue
    Write-Host "Database pull complete ($tableCount public tables)." -ForegroundColor Green
}

Write-Host ""
Write-Host "Done. Local env preserved; restart dev if needed:" -ForegroundColor Green
Write-Host "  npm run dev:restart"
exit 0
