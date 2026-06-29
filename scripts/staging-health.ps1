# Health check staging stack (phase 8.1)
param(
    [string]$ApiBase = "http://127.0.0.1:8000",
    [string]$WebBase = "http://127.0.0.1:3000"
)

$ErrorActionPreference = "Stop"
$failed = 0

function Test-Endpoint {
    param([string]$Name, [string]$Url, [scriptblock]$Assert)
    try {
        $r = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 15
        $ok = & $Assert $r
        $mark = if ($ok) { "OK" } else { "FAIL" }
        Write-Host "[$mark] $Name $Url (HTTP $($r.StatusCode))"
        if (-not $ok) { $script:failed++ }
    } catch {
        Write-Host "[FAIL] $Name $Url — $($_.Exception.Message)"
        $script:failed++
    }
}

Test-Endpoint "API health" "$ApiBase/health" {
    param($r)
    $body = $r.Content | ConvertFrom-Json
    $body.status -eq "ok" -and $body.database -eq "ok"
}

Test-Endpoint "API metrics" "$ApiBase/metrics" {
    param($r) $r.StatusCode -eq 200
}

Test-Endpoint "Frontend home" $WebBase {
    param($r) $r.StatusCode -eq 200
}

Write-Host ""
if ($failed -eq 0) {
    Write-Host "STAGING_HEALTH_OK"
    exit 0
}
Write-Host "$failed check(s) failed"
exit 1
