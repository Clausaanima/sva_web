# Create idx_products_name_trgm after pg_trgm is enabled in Yandex Console for database sva.
# Usage: .\scripts\yandex-pg-postimport-trgm.ps1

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
    throw "Cannot parse DATABASE_URL in $envFile"
}

$dbLine = Get-Content $envFile | Where-Object { $_ -match '^DATABASE_URL=' } | Select-Object -First 1
$cloud = Parse-DatabaseUrl -Url ($dbLine -replace '^DATABASE_URL=', '')
$psql = Find-PgTool "psql"
$env:PGPASSWORD = $cloud.Password

$trgm = (& $psql -h $cloud.Host -p $cloud.Port -U $cloud.User -d $cloud.Database -tAc `
    "SELECT 1 FROM pg_extension WHERE extname='pg_trgm'").Trim()
if ($trgm -ne "1") {
    throw "pg_trgm not enabled. Yandex Console: cluster sva-prod-pg -> Databases -> sva -> Extensions -> pg_trgm"
}

Write-Host "Creating idx_products_name_trgm ..."
& $psql -h $cloud.Host -p $cloud.Port -U $cloud.User -d $cloud.Database -v ON_ERROR_STOP=1 -c `
    "CREATE INDEX IF NOT EXISTS idx_products_name_trgm ON products USING gin (name gin_trgm_ops);"

Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
Write-Host "Done." -ForegroundColor Green
