# SSH-туннель: локальный ПК -> PostgreSQL в Yandex Cloud через ВМ sva-prod-app.
#
# Использование:
#   1. В $PgHost подставьте FQDN из консоли: Managed PostgreSQL -> sva-prod-pg -> Подключение
#   2. Запустите в отдельном окне PowerShell (окно не закрывать):
#        .\scripts\ssh-yandex-pg-tunnel.ps1
#   3. В site/backend/.env временно:
#        DATABASE_URL=postgresql+psycopg://postgres:<пароль>@127.0.0.1:15432/sva?sslmode=require
#   4. npm run dev:restart (только backend или оба)
#
param(
    [string]$VmHost = "111.88.150.244",
    [string]$VmUser = "ubuntu",
    [string]$KeyPath = "$env:USERPROFILE\.ssh\sva_prod_ed25519",
    [string]$PgHost = "",
    [int]$PgPort = 6432,
    [int]$LocalPort = 15432
)

$ErrorActionPreference = "Stop"

$localConfig = Join-Path $PSScriptRoot "yandex-pg-tunnel.local.ps1"
if (Test-Path $localConfig) {
    . $localConfig
}

if (-not $PgHost) {
    Write-Error @"
PgHost не задан. Скопируйте scripts/yandex-pg-tunnel.local.ps1.example
-> scripts/yandex-pg-tunnel.local.ps1 и вставьте FQDN из Yandex (Подключение).
"@
}

if (-not (Test-Path $KeyPath)) {
    Write-Error "SSH key not found: $KeyPath"
}

Write-Host "Tunnel: 127.0.0.1:$LocalPort -> ${PgHost}:$PgPort via $VmUser@${VmHost}"
Write-Host "Keep this window open. Ctrl+C to stop."
Write-Host ""
Write-Host "DATABASE_URL example:"
Write-Host "postgresql+psycopg://postgres:<password>@127.0.0.1:${LocalPort}/sva?sslmode=require"
Write-Host ""

ssh -i $KeyPath `
    -o ServerAliveInterval=30 `
    -o ServerAliveCountMax=3 `
    -N `
    -L "${LocalPort}:${PgHost}:${PgPort}" `
    "${VmUser}@${VmHost}"
