# Verify postgres user can connect to database sva via SSH tunnel.
# If blocked: Yandex Console -> Managed PostgreSQL -> sva-prod-pg -> Users -> postgres
#   -> Permissions -> add database "sva" (and set conn limit if 0).
# Optional: reset password for postgres and update .env if needed.
#
# Usage: .\scripts\yandex-pg-verify-postgres.ps1

$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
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
    throw "Cannot parse DATABASE_URL"
}

$dbLine = Get-Content $envFile | Where-Object { $_ -match '^DATABASE_URL=' } | Select-Object -First 1
$base = Parse-DatabaseUrl -Url ($dbLine -replace '^DATABASE_URL=', '')
$psql = Find-PgTool "psql"

Write-Host "Current .env user: $($base.User) -> $($base.Database) on $($base.Host):$($base.Port)"

$pgPassLine = Get-Content $envFile | Where-Object { $_ -match '^#?\s*YANDEX_POSTGRES_PASSWORD=' } | Select-Object -First 1
if ($pgPassLine -match '^YANDEX_POSTGRES_PASSWORD=(.+)$') {
    $pgPassword = $matches[1].Trim()
} else {
    Write-Host ""
    Write-Host "To test postgres user, add to site/backend/.env (not committed):" -ForegroundColor Yellow
    Write-Host "  YANDEX_POSTGRES_PASSWORD=<password from Yandex Users -> postgres>"
    Write-Host "Then re-run this script."
    exit 0
}

$env:PGPASSWORD = $pgPassword
Write-Host "Testing postgres -> $($base.Database) ..."
& $psql -h $base.Host -p $base.Port -U postgres -d $base.Database -c "SELECT current_user, rolcreaterole, rolsuper;"
$code = $LASTEXITCODE
Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue

if ($code -eq 0) {
    Write-Host "postgres user OK." -ForegroundColor Green
} else {
    Write-Host ""
    Write-Host "Fix in Yandex Console (cluster sva-prod-pg):" -ForegroundColor Yellow
    Write-Host "  1. Users -> postgres -> Permissions -> add database sva"
    Write-Host "  2. If conn_limit=0, set e.g. 50"
    Write-Host "  3. Users -> postgres -> Change password (if auth fails after permissions)"
    exit 1
}
