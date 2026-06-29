# Staging/local API smoke (SMK-01..SMK-07, SMK-14) — B04 protocol automation
# Usage: .\scripts\staging_smoke_api.ps1 [-BaseUrl http://127.0.0.1:8000]
param(
    [string]$BaseUrl = "http://127.0.0.1:8000"
)

$ErrorActionPreference = "Stop"
$results = [System.Collections.Generic.List[object]]::new()

function Add-Result {
    param([string]$Id, [string]$Name, [bool]$Pass, [string]$Detail = "")
    $results.Add([pscustomobject]@{ Id = $Id; Name = $Name; Pass = $Pass; Detail = $Detail })
    $mark = if ($Pass) { "PASS" } else { "FAIL" }
    Write-Host "[$mark] $Id $Name $Detail"
}

$rid = [guid]::NewGuid().ToString()
$headers = @{ "X-Request-ID" = $rid; "Content-Type" = "application/json" }

try {
    $h = Invoke-RestMethod -Uri "$BaseUrl/health" -Headers $headers -Method Get
    Add-Result "SMK-14" "Health / version" ($h.status -in @("ok", "degraded")) "status=$($h.status) db=$($h.database)"
} catch {
    Add-Result "SMK-14" "Health" $false $_.Exception.Message
}

try {
    $m = Invoke-WebRequest -Uri "$BaseUrl/metrics" -Headers $headers -Method Get -UseBasicParsing
    Add-Result "OBS-01" "Metrics endpoint" ($m.StatusCode -eq 200) "len=$($m.Content.Length)"
} catch {
    Add-Result "OBS-01" "Metrics endpoint" $false $_.Exception.Message
}

try {
    $login = Invoke-RestMethod -Uri "$BaseUrl/api/v1/auth/login" -Headers $headers -Method Post `
        -Body (@{ username = "demo"; password = "SvaDemo_2026!" } | ConvertTo-Json)
    $auth = $headers.Clone()
    $auth["Authorization"] = "Bearer $($login.access_token)"
    Add-Result "SMK-01" "Auth login" $true "token OK"
} catch {
    Add-Result "SMK-01" "Auth login" $false $_.Exception.Message
    $auth = $null
}

if ($auth) {
    try {
        $cat = Invoke-RestMethod -Uri "$BaseUrl/api/v1/catalog?limit=5" -Headers $headers -Method Get
        $total = if ($cat.total) { $cat.total } else { $cat.Count }
        Add-Result "SMK-02" "Catalog list" ($total -ge 1) "total=$total"
    } catch {
        Add-Result "SMK-02" "Catalog list" $false $_.Exception.Message
    }

    try {
        $delivery = (Get-Date).AddDays(4).ToString("yyyy-MM-dd")
        $catItem = Invoke-RestMethod -Uri "$BaseUrl/api/v1/catalog?scope=in_stock&limit=50" -Headers $headers
        $item = $catItem.items | Where-Object { $_.stock_quantity -gt 0 } | Select-Object -First 1
        if (-not $item) { throw "No in_stock items with stock_quantity > 0" }
        $orderBody = @{
            client_id = "e2000001-0001-4001-8001-000000000001"
            delivery_date = $delivery
            delivery_slot = "first_half"
            delivery_address = "Moscow, smoke test address 1"
            items = @(@{
                link_id = $item.link_id
                quantity = 3
                price_rub = [double]$item.price_rub
            })
        } | ConvertTo-Json -Depth 6
        $idem = [guid]::NewGuid().ToString()
        $authIdem = $auth.Clone()
        $authIdem["Idempotency-Key"] = $idem
        $order = Invoke-RestMethod -Uri "$BaseUrl/api/v1/orders" -Headers $authIdem -Method Post -Body $orderBody
        Add-Result "SMK-03" "Create order" ($order.status -eq "sent_to_manager") "id=$($order.id)"
        Add-Result "SMK-05" "Manager contact" ([bool]$order.manager_contact.manager_name) ""

        $order2 = Invoke-RestMethod -Uri "$BaseUrl/api/v1/orders" -Headers $authIdem -Method Post -Body $orderBody
        Add-Result "SMK-12" "Idempotency" ($order2.id -eq $order.id) ""

        try {
            Invoke-RestMethod -Uri "$BaseUrl/api/v1/orders/$($order.id)/status" -Headers $auth -Method Patch `
                -Body (@{ status = "draft" } | ConvertTo-Json) | Out-Null
            Add-Result "SMK-06" "Status downgrade 409" $false "expected 409"
        } catch {
            $code = $_.ErrorDetails.Message
            Add-Result "SMK-06" "Status downgrade 409" ($code -match "409|ORDER_STATUS") ""
        }
    } catch {
        Add-Result "SMK-03" "Create order" $false $_.Exception.Message
    }
}

$failed = @($results | Where-Object { -not $_.Pass })
Write-Host ""
Write-Host "Summary: $($results.Count) checks, $($failed.Count) failed, request_id=$rid"
if ($failed.Count -gt 0) { exit 1 }
Write-Host "STAGING_SMOKE_API_OK"
