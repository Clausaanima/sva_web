# Deploy SVA Web to Yandex App VPS (svabot.ru).
#
# Prerequisites:
#   - DNS A svabot.ru -> 111.88.150.244 (Yandex VM)
#   - SSH key: %USERPROFILE%\.ssh\sva_prod_ed25519
#   - site/backend/.env.production for prod DB (deploy/env.prod.example)
#
# Usage:
#   .\scripts\deploy-prod.ps1
#   .\scripts\deploy-prod.ps1 -RunDbMigrate   # alembic + seasonality/supply seeds
#   .\scripts\deploy-prod.ps1 -BootstrapVm    # first time: install docker/nginx
#   .\scripts\deploy-prod.ps1 -HttpsEmail you@example.com   # after DNS propagates
#   .\scripts\deploy-prod.ps1 -WebOnly   # rebuild/restart frontend only (homepage, catalog UI)

param(
    [string]$VmHost = "111.88.150.244",
    [string]$VmUser = "ubuntu",
    [string]$KeyPath = "$env:USERPROFILE\.ssh\sva_prod_ed25519",
    [string]$Domain = "svabot.ru",
    [string]$PgHost = "rc1b-qnhh4ilf9dbdla9n.mdb.yandexcloud.net",
    [int]$PgPort = 6432,
    [string]$HttpsEmail = "",
    [switch]$BootstrapVm = $false,
    [switch]$SkipBuild = $false,
    [switch]$RunDbMigrate = $false,
    [switch]$WebOnly = $false
)

$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$remoteDir = "/opt/sva"
$archive = Join-Path $env:TEMP ("sva-deploy-{0}.tgz" -f [guid]::NewGuid().ToString("N").Substring(0, 8))

if (-not (Test-Path $KeyPath)) { throw "SSH key not found: $KeyPath" }
$localEnv = Join-Path $root "site\backend\.env"
$prodEnvLocal = Join-Path $root "site\backend\.env.production"
if (Test-Path $prodEnvLocal) {
    $localEnv = $prodEnvLocal
    Write-Host "Using production credentials: site/backend/.env.production" -ForegroundColor Cyan
} elseif (-not (Test-Path $localEnv)) {
    throw "Missing $localEnv. Create site/backend/.env.production (see deploy/env.prod.example)."
}

$sshArgs = @("-i", $KeyPath, "-o", "BatchMode=yes", "-o", "StrictHostKeyChecking=accept-new")
function Invoke-Ssh {
    param([string]$Cmd)
    $prevEap = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    try {
        & ssh @sshArgs "${VmUser}@${VmHost}" $Cmd 2>&1 | ForEach-Object {
            if ($_ -is [System.Management.Automation.ErrorRecord]) {
                Write-Host $_.ToString()
            } else {
                $_
            }
        }
        if ($LASTEXITCODE -ne 0) {
            throw "SSH failed (exit $LASTEXITCODE): $Cmd"
        }
    } finally {
        $ErrorActionPreference = $prevEap
    }
}
function Invoke-Scp {
    param([string]$Local, [string]$Remote)
    & scp @sshArgs $Local "${VmUser}@${VmHost}:${Remote}"
    if ($LASTEXITCODE -ne 0) {
        throw "SCP failed (exit $LASTEXITCODE): $Local -> $Remote"
    }
}

function Parse-DatabaseUrl {
    param([string]$Url)
    if ($Url -match '^postgresql\+psycopg://([^:]+):([^@]+)@([^:/]+):(\d+)/([^?]+)(\?.*)?$') {
        return @{
            User = $matches[1]
            PasswordEnc = $matches[2]
            Database = $matches[5]
            Query = $matches[6]
        }
    }
    throw "Cannot parse DATABASE_URL in $localEnv"
}

function Get-EnvValue {
    param([string]$Name)
    $line = Get-Content $localEnv | Where-Object { $_ -match "^${Name}=" } | Select-Object -First 1
    if (-not $line) { return $null }
    return ($line -replace "^${Name}=", "").Trim()
}

function Test-PlaceholderSecret {
    param([string]$Value)
    if (-not $Value) { return $true }
    $v = $Value.Trim()
    if ($v.Length -lt 16) { return $true }
    if ($v.ToLower().StartsWith("change-me")) { return $true }
    return $false
}

function New-Secret {
    param([int]$Length = 32)
    -join ((48..57) + (65..90) + (97..122) | Get-Random -Count $Length | ForEach-Object { [char]$_ })
}

function Set-ProdEnvValue {
    param([string]$Name, [string]$Value)
    if ($localEnv -notlike "*\.env.production") { return }
    $lines = Get-Content $localEnv
    $found = $false
    $out = foreach ($line in $lines) {
        if ($line -match "^${Name}=") {
            $found = $true
            "${Name}=$Value"
        } else {
            $line
        }
    }
    if (-not $found) { $out += "${Name}=$Value" }
    $utf8NoBom = New-Object System.Text.UTF8Encoding $false
    [System.IO.File]::WriteAllLines($localEnv, $out, $utf8NoBom)
}

$deployLabel = if ($WebOnly) { "frontend (web) only" } else { "full stack" }
Write-Host "=== SVA deploy ($deployLabel) -> $Domain ($VmHost) ===" -ForegroundColor Cyan

$dbUrl = Get-EnvValue "DATABASE_URL"
if (-not $dbUrl) { throw "DATABASE_URL missing in $localEnv" }
if ($dbUrl -match '127\.0\.0\.1|localhost' -and $localEnv -notlike "*\.env\.production") {
    throw "DATABASE_URL points to localhost. Create site/backend/.env.production (deploy/env.prod.example)."
}
$db = Parse-DatabaseUrl -Url $dbUrl
$apiUrl = Get-EnvValue "DATABASE_API_URL"
$apiDb = if ($apiUrl) { Parse-DatabaseUrl -Url $apiUrl } else { $db }

$jwt = Get-EnvValue "JWT_SECRET_KEY"
if (Test-PlaceholderSecret $jwt) {
    $jwt = New-Secret -Length 40
    Write-Host "Generated JWT_SECRET_KEY for prod." -ForegroundColor Yellow
    Set-ProdEnvValue -Name "JWT_SECRET_KEY" -Value $jwt
}

$svaApiPassword = Get-EnvValue "SVA_API_PASSWORD"
if (-not $svaApiPassword -and (Test-Path (Join-Path $root "site\backend\.env"))) {
    $devLine = Get-Content (Join-Path $root "site\backend\.env") | Where-Object { $_ -match "^SVA_API_PASSWORD=" } | Select-Object -First 1
    if ($devLine) { $svaApiPassword = ($devLine -replace "^SVA_API_PASSWORD=", "").Trim() }
}
if (-not $svaApiPassword -or $svaApiPassword -eq "SvaApi_Dev_2026!") {
    $svaApiPassword = "SvaProdApi_$(New-Secret -Length 24)!"
    Write-Host "Generated SVA_API_PASSWORD for prod (save for 1C EPF ApiPassword)." -ForegroundColor Yellow
    Set-ProdEnvValue -Name "SVA_API_PASSWORD" -Value $svaApiPassword
}

$accessCodePepper = Get-EnvValue "ACCESS_CODE_PEPPER"
if (Test-PlaceholderSecret $accessCodePepper) {
    $accessCodePepper = New-Secret -Length 32
    Write-Host "Generated ACCESS_CODE_PEPPER for prod." -ForegroundColor Yellow
    Set-ProdEnvValue -Name "ACCESS_CODE_PEPPER" -Value $accessCodePepper
}

$onecSyncTransport = Get-EnvValue "ONEC_SYNC_TRANSPORT"
if (-not $onecSyncTransport) {
    $onecSyncTransport = "http"
    Set-ProdEnvValue -Name "ONEC_SYNC_TRANSPORT" -Value $onecSyncTransport
}

$metricsToken = Get-EnvValue "METRICS_TOKEN"
if (Test-PlaceholderSecret $metricsToken) {
    $metricsToken = New-Secret -Length 40
    Write-Host "Generated METRICS_TOKEN for prod." -ForegroundColor Yellow
    Set-ProdEnvValue -Name "METRICS_TOKEN" -Value $metricsToken
}

function Get-EnvOrDefault {
    param([string]$Name, [string]$Default)
    $v = Get-EnvValue $Name
    if ($null -eq $v -or $v.Trim() -eq "") { return $Default }
    return $v.Trim()
}

# P0/P3 hardening (defaults match deploy/env.prod.example for App VPS 8 vCPU)
$webConcurrency = Get-EnvOrDefault "WEB_CONCURRENCY" "4"
$gunicornTimeout = Get-EnvOrDefault "GUNICORN_TIMEOUT" "300"
$dbPoolSize = Get-EnvOrDefault "DB_POOL_SIZE" "5"
$dbMaxOverflow = Get-EnvOrDefault "DB_MAX_OVERFLOW" "5"
$dbPoolRecycle = Get-EnvOrDefault "DB_POOL_RECYCLE_SEC" "1800"
$dbStmtTimeout = Get-EnvOrDefault "DB_STATEMENT_TIMEOUT_MS" "15000"
$dbAdminStmtTimeout = Get-EnvOrDefault "DB_ADMIN_STATEMENT_TIMEOUT_MS" "0"
$slowRequestMs = Get-EnvOrDefault "SLOW_REQUEST_THRESHOLD_MS" "500"
$slowSqlMs = Get-EnvOrDefault "SLOW_SQL_THRESHOLD_MS" "500"
$ymCounter = Get-EnvOrDefault "NEXT_PUBLIC_YM_COUNTER_ID" "110737562"

foreach ($pair in @(
    @{ N = "WEB_CONCURRENCY"; V = $webConcurrency },
    @{ N = "GUNICORN_TIMEOUT"; V = $gunicornTimeout },
    @{ N = "DB_POOL_SIZE"; V = $dbPoolSize },
    @{ N = "DB_MAX_OVERFLOW"; V = $dbMaxOverflow },
    @{ N = "DB_POOL_RECYCLE_SEC"; V = $dbPoolRecycle },
    @{ N = "DB_STATEMENT_TIMEOUT_MS"; V = $dbStmtTimeout },
    @{ N = "DB_ADMIN_STATEMENT_TIMEOUT_MS"; V = $dbAdminStmtTimeout },
    @{ N = "SLOW_REQUEST_THRESHOLD_MS"; V = $slowRequestMs },
    @{ N = "SLOW_SQL_THRESHOLD_MS"; V = $slowSqlMs },
    @{ N = "NEXT_PUBLIC_YM_COUNTER_ID"; V = $ymCounter }
)) {
    Set-ProdEnvValue -Name $pair.N -Value $pair.V
}

Set-ProdEnvValue -Name "ENVIRONMENT" -Value "production"

$publicUrl = "https://$Domain"
$query = if ($db.Query) { $db.Query } else { "?sslmode=require" }
$cloudDbUrl = "postgresql+psycopg://$($db.User):$($db.PasswordEnc)@${PgHost}:${PgPort}/$($db.Database)${query}"
$cloudApiDbUrl = "postgresql+psycopg://$($apiDb.User):$($apiDb.PasswordEnc)@${PgHost}:${PgPort}/$($apiDb.Database)${query}"

$envProd = @(
    "ENVIRONMENT=production"
    "DATABASE_URL=$cloudDbUrl"
    "DATABASE_API_URL=$cloudApiDbUrl"
    "JWT_SECRET_KEY=$jwt"
    "SVA_API_PASSWORD=$svaApiPassword"
    "ACCESS_CODE_PEPPER=$accessCodePepper"
    "CORS_ORIGINS=https://$Domain,https://www.$Domain"
    "SITE_PUBLIC_URL=$publicUrl"
    "PUBLIC_SITE_URL=$publicUrl"
    "REDIS_URL=redis://redis:6379/0"
    "METRICS_TOKEN=$metricsToken"
    "WEB_CONCURRENCY=$webConcurrency"
    "GUNICORN_TIMEOUT=$gunicornTimeout"
    "DB_POOL_SIZE=$dbPoolSize"
    "DB_MAX_OVERFLOW=$dbMaxOverflow"
    "DB_POOL_RECYCLE_SEC=$dbPoolRecycle"
    "DB_STATEMENT_TIMEOUT_MS=$dbStmtTimeout"
    "DB_ADMIN_STATEMENT_TIMEOUT_MS=$dbAdminStmtTimeout"
    "SLOW_REQUEST_THRESHOLD_MS=$slowRequestMs"
    "SLOW_SQL_THRESHOLD_MS=$slowSqlMs"
    "API_MEM_LIMIT=$(Get-EnvOrDefault 'API_MEM_LIMIT' '3g')"
    "API_CPUS=$(Get-EnvOrDefault 'API_CPUS' '4')"
    "WEB_MEM_LIMIT=$(Get-EnvOrDefault 'WEB_MEM_LIMIT' '1536m')"
    "WEB_CPUS=$(Get-EnvOrDefault 'WEB_CPUS' '2')"
    "SYNC_MEM_LIMIT=$(Get-EnvOrDefault 'SYNC_MEM_LIMIT' '2g')"
    "SYNC_CPUS=$(Get-EnvOrDefault 'SYNC_CPUS' '2')"
    "REDIS_MEM_LIMIT=$(Get-EnvOrDefault 'REDIS_MEM_LIMIT' '512m')"
    "REDIS_CPUS=$(Get-EnvOrDefault 'REDIS_CPUS' '1')"
    "REDIS_MAXMEMORY=$(Get-EnvOrDefault 'REDIS_MAXMEMORY' '384mb')"
    "NEXT_PUBLIC_YM_COUNTER_ID=$ymCounter"
    "ONEC_SYNC_TRANSPORT=$onecSyncTransport"
    "ONEC_EXCHANGE_ROOT=/exchange"
    "ONEC_EXCHANGE_MOUNT=$(Get-EnvOrDefault 'ONEC_EXCHANGE_MOUNT' '/opt/sva/exchange')"
    "S3_CATALOG_ENABLED=$(Get-EnvValue 'S3_CATALOG_ENABLED')"
    "S3_ENDPOINT=$(Get-EnvValue 'S3_ENDPOINT')"
    "S3_BUCKET=$(Get-EnvValue 'S3_BUCKET')"
    "S3_ACCESS_KEY=$(Get-EnvValue 'S3_ACCESS_KEY')"
    "S3_SECRET_KEY=$(Get-EnvValue 'S3_SECRET_KEY')"
    "S3_REGION=$(Get-EnvValue 'S3_REGION')"
    "CDN_PUBLIC_URL=$(Get-EnvValue 'CDN_PUBLIC_URL')"
)

foreach ($name in @("GIGACHAT_CREDENTIALS", "GIGACHAT_VERIFY_SSL")) {
    $v = Get-EnvValue $name
    if ($v) { $envProd += "${name}=$v" }
}

$envProdPath = Join-Path $env:TEMP "sva.env.prod"
$utf8NoBom = New-Object System.Text.UTF8Encoding $false
# Unix LF only — CRLF in env values breaks curl headers and some parsers
[System.IO.File]::WriteAllText($envProdPath, (($envProd -join "`n") + "`n"), $utf8NoBom)

if ($BootstrapVm) {
    Write-Host "Bootstrapping VM (docker, nginx) ..."
    Invoke-Scp -Local (Join-Path $root "deploy\bootstrap-vm.sh") -Remote "/tmp/bootstrap-vm.sh"
    Invoke-Ssh "sed -i 's/\r$//' /tmp/bootstrap-vm.sh && sudo bash /tmp/bootstrap-vm.sh"
}

Write-Host "Packing sources ..."
if (Test-Path $archive) { Remove-Item $archive -Force }
$tarExclude = @(
    "--exclude=.git",
    "--exclude=node_modules",
    "--exclude=site/frontend/.next",
    "--exclude=site/backend/.venv",
    "--exclude=project/database/backups",
    "--exclude=**/__pycache__"
)
Push-Location $root
try {
    & tar -czf $archive @tarExclude .
} finally {
    Pop-Location
}

Write-Host "Uploading to $remoteDir ..."
Invoke-Ssh "sudo mkdir -p $remoteDir && sudo chown ubuntu:ubuntu $remoteDir"
Invoke-Scp -Local $archive -Remote "${remoteDir}/sva-deploy.tgz"
Invoke-Scp -Local $envProdPath -Remote "${remoteDir}/.env.prod"
if (-not $WebOnly) {
    Invoke-Scp -Local (Join-Path $root "deploy\nginx\svabot.ru.conf") -Remote "/tmp/svabot.ru.conf"
    Invoke-Scp -Local (Join-Path $root "deploy\nginx\sva-cache.conf") -Remote "/tmp/sva-cache.conf"
}

$remoteScript = @'
set -e
cd /opt/sva
# tar -x does not delete orphans; wipe app trees so removed local files cannot break the build
rm -rf site/frontend/src site/backend/app
tar -xzf sva-deploy.tgz
'@

if (-not $WebOnly) {
    $remoteScript += @'

sudo cp /tmp/svabot.ru.conf /etc/nginx/sites-available/svabot.ru
sudo ln -sf /etc/nginx/sites-available/svabot.ru /etc/nginx/sites-enabled/svabot.ru
sudo rm -f /etc/nginx/sites-enabled/default
sudo cp /tmp/sva-cache.conf /etc/nginx/conf.d/sva-cache.conf
sudo mkdir -p /var/cache/nginx/media /var/www/certbot
if [ -f /etc/letsencrypt/options-ssl-nginx.conf ]; then
  true
else
  sudo certbot install --cert-name svabot.ru --nginx 2>/dev/null || true
fi
sudo nginx -t
sudo systemctl reload nginx
'@
}

if ($WebOnly) {
    if (-not $SkipBuild) {
        $remoteScript += @'

sudo docker compose -f docker-compose.prod.yml --env-file .env.prod build web
sudo docker compose -f docker-compose.prod.yml --env-file .env.prod up -d web
'@
    } else {
        $remoteScript += @'

sudo docker compose -f docker-compose.prod.yml --env-file .env.prod up -d web
'@
    }
} elseif (-not $SkipBuild) {
    # Plan: migrate before traffic on new code (build → alembic → up -d)
    $remoteScript += @'

docker compose -f docker-compose.prod.yml --env-file .env.prod build
echo "=== DB migrate (before up -d) ==="
docker compose -f docker-compose.prod.yml --env-file .env.prod run --rm --no-deps --entrypoint alembic api upgrade head
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d
'@
} else {
    $remoteScript += @'

docker compose -f docker-compose.prod.yml --env-file .env.prod up -d
'@
}

if (-not $WebOnly) {
    $remoteScript = $remoteScript -replace 'docker compose', 'sudo docker compose'
}

$remoteScript += @'

sleep 5

# Обновить healthcheck-скрипт и cron (P3-15)
if [ -f /opt/sva/scripts/healthcheck-cron.sh ]; then
  sudo cp /opt/sva/scripts/healthcheck-cron.sh /usr/local/bin/sva-healthcheck
  sudo chmod +x /usr/local/bin/sva-healthcheck
  if ! crontab -u ubuntu -l 2>/dev/null | grep -q sva-healthcheck; then
    (crontab -u ubuntu -l 2>/dev/null; echo "* * * * * ALERT_EMAIL= /usr/local/bin/sva-healthcheck >> /var/log/sva-health.log 2>&1") | crontab -u ubuntu -
    echo "Cron healthcheck installed."
  fi
fi
'@

if (-not $WebOnly) {
    $remoteScript += @'
curl -sf http://127.0.0.1:8000/health | head -c 200 || true
echo ""
METRICS_TOKEN=$(grep '^METRICS_TOKEN=' .env.prod | cut -d= -f2- | tr -d '\r')
HTTP_METRICS=$(curl -sf -o /dev/null -w "%{http_code}" -H "Authorization: Bearer ${METRICS_TOKEN}" http://127.0.0.1:8000/metrics || echo 000)
echo "metrics:${HTTP_METRICS}"
'@
}

$remoteScript += @'
curl -sf -o /dev/null -w "web:%{http_code}\n" http://127.0.0.1:3000/ || true
'@

if ($RunDbMigrate -and -not $WebOnly) {
    # alembic already ran before up -d; here only content seeds
    $remoteScript += @'

echo "=== content seed ==="
sudo docker compose -f docker-compose.prod.yml --env-file .env.prod exec -T api python scripts/seed_staff.py
sudo docker compose -f docker-compose.prod.yml --env-file .env.prod exec -T api python scripts/seed_seasonality_posts.py
sudo docker compose -f docker-compose.prod.yml --env-file .env.prod exec -T api python scripts/seed_supply_schedule.py
curl -sf http://127.0.0.1:8000/api/v1/seasonality | python3 -c "import sys,json; d=json.load(sys.stdin); print('seasonality items:', len(d.get('items',[])), 'schedule days:', len(d.get('supply_schedule',[])))"
'@
}

if (-not $WebOnly) {
    $remoteScript += @'

echo "=== sync API smoke ==="
SYNC_PW=$(grep '^SVA_API_PASSWORD=' .env.prod | cut -d= -f2- | tr -d '\r')
curl -sf -X POST http://127.0.0.1:8000/api/v1/sync/ping \
  -H "Content-Type: application/json" \
  -H "X-SVA-API-Password: ${SYNC_PW}" \
  -H "X-Request-ID: $(uuidgen)" \
  -d '{"sync_type":"ping"}' | head -c 200 || echo "sync-ping-failed"
echo ""
curl -sf -o /dev/null -w "sync-outgoing:%{http_code}\n" \
  -H "X-SVA-API-Password: ${SYNC_PW}" \
  -H "X-Request-ID: $(uuidgen)" \
  http://127.0.0.1:8000/api/v1/sync/orders/outgoing || true
'@
}

$scriptPath = Join-Path $env:TEMP "sva-remote-deploy.sh"
[System.IO.File]::WriteAllText($scriptPath, ($remoteScript -replace "`r`n", "`n"))
Invoke-Scp -Local $scriptPath -Remote "/tmp/sva-remote-deploy.sh"
Invoke-Ssh "sed -i 's/\r$//' /tmp/sva-remote-deploy.sh && bash /tmp/sva-remote-deploy.sh"

if ($HttpsEmail) {
    Write-Host "Requesting Let's Encrypt certificate ..."
    Invoke-Ssh "sudo certbot --nginx -d $Domain -d www.$Domain --non-interactive --agree-tos -m $HttpsEmail --redirect"
}

Write-Host ""
Write-Host "Deploy finished." -ForegroundColor Green
Write-Host "  http://$VmHost  (until DNS -> $VmHost)"
Write-Host "  https://$Domain (after DNS A record -> $VmHost)"
Write-Host "  ONEC_SYNC_TRANSPORT=$onecSyncTransport"
Write-Host "  SVA_API_PASSWORD configured (use same value in 1C EPF X-SVA-API-Password)."
Write-Host ""
$dns = Resolve-DnsName $Domain -Type A -ErrorAction SilentlyContinue | Select-Object -First 1
if ($dns -and $dns.IPAddress -ne $VmHost) {
    Write-Host "DNS warning: $Domain -> $($dns.IPAddress) (expected $VmHost)" -ForegroundColor Yellow
    Write-Host "Update A record at your domain registrar."
}

Remove-Item $envProdPath, $scriptPath -ErrorAction SilentlyContinue
