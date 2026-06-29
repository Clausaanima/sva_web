# Sync brand SVGs from site/resources/brand → public/brand (development-plan 4.3)
$ErrorActionPreference = "Stop"
$root = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$src = Join-Path $root "site\resources\brand"
$dst = Join-Path $PSScriptRoot "..\public\brand"
New-Item -ItemType Directory -Force -Path $dst | Out-Null
Copy-Item "$src\*" $dst -Force
Write-Host "Brand assets copied to $dst"
