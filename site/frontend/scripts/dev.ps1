# Start Next.js dev server (development-plan 0.2 / 4.3)
$ErrorActionPreference = "Stop"
$frontend = Split-Path $PSScriptRoot -Parent
Set-Location $frontend

Write-Host "Directory: $frontend"
Write-Host "Node: $(node -v)"

node scripts/check-node.mjs
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

if (-not (Test-Path "node_modules")) {
  Write-Host "Running npm install..."
  npm install
}

if (-not (Test-Path ".env.local")) {
  if (Test-Path ".env.example") {
    Copy-Item ".env.example" ".env.local"
    Write-Host "Created .env.local from .env.example"
  }
}

Write-Host ""
Write-Host "Starting http://127.0.0.1:3000 (first compile may take ~10s)..."
Write-Host ""

npm run dev -- --hostname 127.0.0.1 --port 3000
