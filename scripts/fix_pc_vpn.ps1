# Fix PC VPN: disable Hamachi/Radmin, connect Amnezia with user03
#Requires -RunAsAdministrator
$ErrorActionPreference = 'Stop'

Write-Host "=== 1. Disable conflicting VPN adapters ===" -ForegroundColor Cyan
foreach ($name in @('Hamachi', 'Radmin VPN')) {
    $adp = Get-NetAdapter -Name $name -ErrorAction SilentlyContinue
    if ($adp -and $adp.Status -eq 'Up') {
        Disable-NetAdapter -Name $name -Confirm:$false
        Write-Host "Disabled: $name"
    } elseif ($adp) {
        Write-Host "Already down: $name"
    } else {
        Write-Host "Not found: $name"
    }
}

Write-Host "`n=== 2. Firewall rules for AmneziaVPN ===" -ForegroundColor Cyan
$exe = 'C:\Program Files\AmneziaVPN\AmneziaVPN.exe'
if (Test-Path $exe) {
    New-NetFirewallRule -DisplayName 'AmneziaVPN (fix)' -Direction Inbound -Program $exe -Action Allow -Profile Any -ErrorAction SilentlyContinue | Out-Null
    New-NetFirewallRule -DisplayName 'AmneziaVPN (fix)' -Direction Outbound -Program $exe -Action Allow -Profile Any -ErrorAction SilentlyContinue | Out-Null
    Write-Host "Firewall rules OK"
} else {
    Write-Host "WARN: AmneziaVPN.exe not found at $exe"
}

Write-Host "`n=== 3. Start AmneziaVPN service ===" -ForegroundColor Cyan
Start-Service AmneziaVPN-service -ErrorAction SilentlyContinue
Set-Service AmneziaVPN-service -StartupType Automatic -ErrorAction SilentlyContinue

Write-Host "`n=== 4. Import config via file association ===" -ForegroundColor Cyan
$conf = 'c:\webSva\vpn_clients\user03.conf'
if (-not (Test-Path $conf)) {
    $conf = 'c:\webSva\vpn_clients\user15.conf'
}
if (Test-Path $exe) -and (Test-Path $conf)) {
  # Open config in Amnezia (user may need to confirm connect in GUI once)
    Start-Process -FilePath $exe -ArgumentList $conf
    Write-Host "Launched AmneziaVPN with $conf"
} else {
    Write-Host "Start Amnezia manually and import: $conf"
}

Write-Host "`n=== 5. Wait for tunnel (30s) ===" -ForegroundColor Cyan
Start-Sleep -Seconds 15
$awg = Get-NetAdapter -Name 'AmneziaVPN' -ErrorAction SilentlyContinue
if ($awg) {
    Write-Host "Tunnel UP: $($awg.Status)"
    Get-NetIPAddress -InterfaceAlias AmneziaVPN -AddressFamily IPv4 -ErrorAction SilentlyContinue | Format-Table IPAddress
} else {
    Write-Host "Tunnel not up yet - click Connect in AmneziaVPN window"
}

Write-Host "`n=== 6. Route check to Telegram ===" -ForegroundColor Cyan
Start-Sleep -Seconds 10
$route = Find-NetRoute -RemoteIPAddress 149.154.166.110 -ErrorAction SilentlyContinue | Select-Object -First 1
if ($route) {
    Write-Host "Route to Telegram: Interface=$($route.InterfaceAlias) Prefix=$($route.DestinationPrefix)"
} else {
    Write-Host "No route found (connect VPN first)"
}

Write-Host "`nDone. If Amnezia window opened - press Connect." -ForegroundColor Green
