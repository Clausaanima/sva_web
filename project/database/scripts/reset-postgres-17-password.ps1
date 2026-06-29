# Run as Administrator. Creates role postgres if missing and sets password.

$ErrorActionPreference = "Stop"
$newPassword = "SvaPostgres_2026!"
$serviceName = "postgresql-x64-17"
$dataDir = "C:\Program Files\PostgreSQL\17\data"
$hbaPath = "$dataDir\pg_hba.conf"
$postgresExe = "C:\Program Files\PostgreSQL\17\bin\postgres.exe"
$psql = "C:\Program Files\PostgreSQL\17\bin\psql.exe"
$createdb = "C:\Program Files\PostgreSQL\17\bin\createdb.exe"
$envFile = "c:\webSva\site\backend\.env"
$bakPath = "c:\webSva\project\database\pg_hba_17.conf.bak"
$sqlFile = "c:\webSva\project\database\scripts\_reset_pg17.sql"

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

@"
DO `$`$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'postgres') THEN
    CREATE ROLE postgres WITH LOGIN SUPERUSER CREATEDB CREATEROLE PASSWORD '$newPassword';
  ELSE
    ALTER ROLE postgres WITH LOGIN SUPERUSER PASSWORD '$newPassword';
  END IF;
END
`$`$;
"@ | Set-Content $sqlFile -Encoding UTF8

Stop-Service $serviceName -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2

# Single-user bootstrap (works without pg_hba / role)
$singleSql = "c:\webSva\project\database\scripts\_single_pg17.sql"
@"
$(Get-Content $sqlFile -Raw)
"@ | Set-Content $singleSql -Encoding ASCII

cmd /c "`"$postgresExe`" --single -D `"$dataDir`" postgres < `"$singleSql`""
if ($LASTEXITCODE -ne 0) {
    Write-Warning "single-user exit code $LASTEXITCODE (may still be OK)"
}

[System.IO.File]::WriteAllText($hbaPath, $trust, [System.Text.UTF8Encoding]::new($false))
Start-Service $serviceName
Start-Sleep -Seconds 4

if ((Get-Service $serviceName).Status -ne 'Running') {
    throw "Service $serviceName failed to start"
}

& $psql -h 127.0.0.1 -p 5432 -U postgres -d postgres -c "SELECT current_user;"
if ($LASTEXITCODE -ne 0) { throw "psql login failed after reset" }

[System.IO.File]::WriteAllText($hbaPath, $original, [System.Text.UTF8Encoding]::new($false))
Restart-Service $serviceName -Force
Start-Sleep -Seconds 3

$env:PGPASSWORD = $newPassword
& $psql -h 127.0.0.1 -p 5432 -U postgres -d postgres -c "SELECT current_user;" | Out-Null
if ($LASTEXITCODE -ne 0) { throw "Password auth failed after restoring scram" }

$dbExists = (& $psql -h 127.0.0.1 -p 5432 -U postgres -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='sva'").Trim()
if ($dbExists -ne "1") {
    & $createdb -h 127.0.0.1 -p 5432 -U postgres sva
}

$null = New-Item -ItemType Directory -Force -Path (Split-Path $envFile)
"DATABASE_URL=postgresql+psycopg://postgres:${newPassword}@127.0.0.1:5432/sva" | Set-Content $envFile -Encoding UTF8

Write-Host ""
Write-Host "SUCCESS" -ForegroundColor Green
Write-Host "pgAdmin: Host 127.0.0.1, Port 5432, Username postgres"
Write-Host "Password: $newPassword"
Write-Host "Database: sva"
Write-Host "Saved: $envFile"
