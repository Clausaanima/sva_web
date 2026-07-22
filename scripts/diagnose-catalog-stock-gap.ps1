# Compare public catalog "in_stock" total vs company stats (all SKUs with stock in DB).
param(
    [string]$ApiBase = "https://svabot.ru/api/v1"
)

$ErrorActionPreference = "Stop"

$stats = (curl.exe -sS "$ApiBase/meta/company/stats" | ConvertFrom-Json)
$catalog = (curl.exe -sS "$ApiBase/catalog?scope=in_stock&limit=1" | ConvertFrom-Json)

Write-Host "=== Catalog vs DB stock ==="
Write-Host ("SKU with stock in DB (stats):     {0}" -f $stats.sku_positions_in_stock)
Write-Host ("Products with stock (stats):      {0}" -f $stats.products_in_stock)
Write-Host ("Products still in transit (stats): {0}" -f $stats.products_in_transit)
Write-Host ("Catalog in_stock total (API):     {0}" -f $catalog.total)
Write-Host ""
$hidden = [int]$stats.products_in_stock - [int]$catalog.total
if ($hidden -gt 0) {
    Write-Host "Gap: $hidden products have warehouse stock in DB but are hidden from /catalog?scope=in_stock."
    Write-Host "Typical cause on current prod: active product_transit row blocks in_stock listing"
    Write-Host "even after receipt; transit sync from 1C re-applies every cycle."
} else {
    Write-Host "No gap detected."
}
