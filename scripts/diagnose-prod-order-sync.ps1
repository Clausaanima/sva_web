# Diagnose 1C <-> prod order sync for a given web order_id.
# Reads SVA_API_PASSWORD from site/backend/.env.production (not echoed).
param(
    [Parameter(Mandatory = $true)]
    [string]$OrderId,
    [string]$ProdEnvFile = "",
    [string]$ApiBase = "https://svabot.ru/api/v1/sync"
)

$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
if (-not $ProdEnvFile) {
    $ProdEnvFile = Join-Path $root "site\backend\.env.production"
}
if (-not (Test-Path $ProdEnvFile)) {
    throw "Missing $ProdEnvFile"
}

$apiPassword = $null
Get-Content $ProdEnvFile | ForEach-Object {
    if ($_ -match '^SVA_API_PASSWORD=(.+)$') {
        $apiPassword = $matches[1].Trim()
    }
}
if (-not $apiPassword) {
    throw "SVA_API_PASSWORD not found in $ProdEnvFile"
}

function Invoke-SyncApi {
    param(
        [string]$Method,
        [string]$Path,
        [string]$Body = ""
    )
    $rid = [guid]::NewGuid().ToString()
    $args = @(
        "-sS", "-X", $Method,
        "$ApiBase$Path",
        "-H", "X-SVA-API-Password: $apiPassword",
        "-H", "X-Request-ID: $rid",
        "-H", "Content-Type: application/json"
    )
    if ($Body) {
        $args += @("-d", $Body)
    }
    $raw = & curl.exe @args
    Write-Host "=== $Method $Path (request_id=$rid) ==="
    Write-Host $raw
    Write-Host ""
    return $raw
}

Write-Host "Order under test: $OrderId"
Write-Host ""

Invoke-SyncApi -Method POST -Path "/ping" -Body '{"sync_type":"ping"}' | Out-Null
$outgoingRaw = Invoke-SyncApi -Method GET -Path "/orders/outgoing?limit=50"
try {
    $outgoing = $outgoingRaw | ConvertFrom-Json
    $match = $outgoing.orders | Where-Object { $_.id -eq $OrderId }
    if ($match) {
        Write-Host "OUTBOX: order is still PENDING in prod outbox (1C has not acked yet)."
        Write-Host ($match | ConvertTo-Json -Depth 6)
    } else {
        Write-Host "OUTBOX: order not in pending queue (already delivered/completed or never enqueued)."
    }
} catch {
    Write-Host "Could not parse outgoing response as JSON."
}

Write-Host ""
Write-Host "1C checks (manual):"
Write-Host "  - Comment must contain: order_id=$OrderId"
Write-Host "  - File: C:\1cAIwork\sync\to_postgresql\state\web_order_snapshots.json"
Write-Host "  - EPF button: «Отправить обновления на сайт» (force)"
