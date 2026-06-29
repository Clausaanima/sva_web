# Swagger-equivalent smoke via live API (step 3.8 owner check)
$ErrorActionPreference = "Stop"
$base = "http://127.0.0.1:8000"
$rid = [guid]::NewGuid().ToString()
$headers = @{ "X-Request-ID" = $rid; "Content-Type" = "application/json" }

Write-Host "1. Health..."
$h = Invoke-RestMethod -Uri "$base/health" -Headers $headers -Method Get
Write-Host "   status=$($h.status) database=$($h.database)"

Write-Host "2. Login..."
$login = Invoke-RestMethod -Uri "$base/api/v1/auth/login" -Headers $headers -Method Post `
    -Body (@{ username = "demo"; password = "SvaDemo_2026!" } | ConvertTo-Json)
$auth = $headers.Clone()
$auth["Authorization"] = "Bearer $($login.access_token)"
Write-Host "   token OK"

Write-Host "3. Catalog..."
$cat = Invoke-RestMethod -Uri "$base/api/v1/catalog" -Headers $headers -Method Get
Write-Host "   products=$($cat.Count) first=$($cat[0].name)"

Write-Host "4. Create order..."
$delivery = (Get-Date).AddDays(4).ToString("yyyy-MM-dd")
$linkId = "d1000001-0010-4001-8001-000000000001"
$orderBody = @{
    client_id = "e2000001-0001-4001-8001-000000000001"
    delivery_date = $delivery
    delivery_slot = "first_half"
    items = @(@{
        link_id = $linkId
        quantity = 3
        price_rub = 97.5
    })
} | ConvertTo-Json -Depth 5
$order = Invoke-RestMethod -Uri "$base/api/v1/orders" -Headers $auth -Method Post -Body $orderBody
Write-Host "   order_id=$($order.id) status=$($order.status) slot=$($order.delivery_slot)"
if ($order.manager_contact.manager_name) {
    Write-Host "   manager=$($order.manager_contact.manager_name)"
}

Write-Host "5. List orders..."
$list = Invoke-RestMethod -Uri "$base/api/v1/orders" -Headers $auth -Method Get
$found = $list | Where-Object { $_.id -eq $order.id }
if (-not $found) { throw "Created order not in list" }
Write-Host "   listed=$($list.Count) includes new order"

Write-Host "SWAGGER_SMOKE_OK request_id=$rid"
