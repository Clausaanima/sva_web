# Поднять staging-стек (phase 8.1)
param(
    [switch]$Build,
    [switch]$Down
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

$envFile = Join-Path $Root ".env.staging"
$example = Join-Path $Root ".env.staging.example"
if (-not (Test-Path $envFile)) {
    if (Test-Path $example) {
        Copy-Item $example $envFile
        Write-Host "Created .env.staging from example — review secrets before prod-like staging."
    } else {
        Write-Warning ".env.staging not found; using compose defaults."
    }
}

$composeArgs = @("-f", "docker-compose.staging.yml")
if (Test-Path $envFile) {
    $composeArgs += @("--env-file", $envFile)
}

if ($Down) {
    docker compose @composeArgs down
    exit $LASTEXITCODE
}

$upArgs = @("up", "-d")
if ($Build) { $upArgs += "--build" }
docker compose @composeArgs @upArgs
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host ""
Write-Host "Staging URLs:"
Write-Host "  Frontend  http://localhost:3000"
Write-Host "  API       http://localhost:8000/health"
Write-Host "  Login     demo / SvaDemo_2026!"
Write-Host ""
Write-Host "Health: powershell -File scripts/staging-health.ps1"
