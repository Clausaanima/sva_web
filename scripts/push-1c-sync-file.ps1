# POST a 1C sync JSON file to production /api/v1/sync/* (catalog, transit, clients).
param(
    [Parameter(Mandatory = $true)]
    [string]$FilePath,
    [string]$ProdEnvFile = "",
    [string]$ApiBase = "https://svabot.ru/api/v1/sync"
)

$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
if (-not $ProdEnvFile) {
    $ProdEnvFile = Join-Path $root "site\backend\.env.production"
}
if (-not (Test-Path $ProdEnvFile)) { throw "Missing $ProdEnvFile" }
if (-not (Test-Path $FilePath)) { throw "Missing $FilePath" }

$apiPassword = $null
Get-Content $ProdEnvFile | ForEach-Object {
    if ($_ -match '^SVA_API_PASSWORD=(.+)$') { $apiPassword = $matches[1].Trim() }
}
if (-not $apiPassword) { throw "SVA_API_PASSWORD not found in $ProdEnvFile" }

$raw = [System.IO.File]::ReadAllBytes($FilePath)
if ($raw.Length -ge 3 -and $raw[0] -eq 0xEF -and $raw[1] -eq 0xBB -and $raw[2] -eq 0xBF) {
    $raw = $raw[3..($raw.Length - 1)]
}
$json = [System.Text.Encoding]::UTF8.GetString($raw) | ConvertFrom-Json
$syncType = [string]$json.sync_type
$route = switch ($syncType) {
    "full" { "catalog" }
    "delta" { "catalog" }
    "transit" { "transit" }
    "clients" { "clients" }
    default { throw "Unsupported sync_type: $syncType" }
}

$rid = [guid]::NewGuid().ToString()
$tmp = Join-Path $env:TEMP ("sync-upload-$rid.json")
[System.IO.File]::WriteAllBytes($tmp, $raw)
try {
    $resp = curl.exe -sS -X POST "$ApiBase/$route" `
        -H "X-SVA-API-Password: $apiPassword" `
        -H "X-Request-ID: $rid" `
        -H "Content-Type: application/json; charset=utf-8" `
        --data-binary "@$tmp"
    Write-Host "=== POST /$route (request_id=$rid) ==="
    Write-Host $resp
}
finally {
    Remove-Item -Force $tmp -ErrorAction SilentlyContinue
}
