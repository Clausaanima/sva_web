#Requires -RunAsAdministrator
param(
    [ValidateSet('full', 'split')]
    [string]$Mode = 'full',
    [string]$ExpectedIp = ''
)

$ErrorActionPreference = 'Continue'

$awg = Get-NetAdapter -Name 'AmneziaVPN' -ErrorAction SilentlyContinue
if (-not $awg -or $awg.Status -ne 'Up') {
    Write-Host 'ERROR: AmneziaVPN not connected. Import config -> Connect -> run this script again.' -ForegroundColor Red
    Read-Host 'Press Enter'
    exit 1
}

$ip = (Get-NetIPAddress -InterfaceAlias AmneziaVPN -AddressFamily IPv4 -ErrorAction SilentlyContinue).IPAddress
Write-Host "Tunnel IP: $ip (mode: $Mode)"
if ($ExpectedIp -and $ip -ne $ExpectedIp) {
    Write-Host "WARN: Expected IP $ExpectedIp but got $ip - wrong profile in Amnezia?" -ForegroundColor Yellow
}

$if = $awg.ifIndex

if ($Mode -eq 'full') {
    cmd /c "route delete 0.0.0.0 mask 128.0.0.0 if $if" 2>$null
    cmd /c "route delete 128.0.0.0 mask 128.0.0.0 if $if" 2>$null
    cmd /c "route add 0.0.0.0 mask 128.0.0.0 0.0.0.0 metric 5 if $if"
    cmd /c "route add 128.0.0.0 mask 128.0.0.0 0.0.0.0 metric 5 if $if"
    Write-Host 'Routes: full tunnel (/1 + /1)'
} else {
    foreach ($p in @('149.154.0.0/16', '91.108.0.0/16', '95.161.64.0/20', '185.76.151.0/24')) {
        New-NetRoute -DestinationPrefix $p -InterfaceIndex $if -RouteMetric 3 -ErrorAction SilentlyContinue | Out-Null
    }
    Write-Host 'Routes: split (Telegram subnets)'
}

Set-DnsClientServerAddress -InterfaceIndex $if -ServerAddresses 1.1.1.1, 8.8.8.8 -ErrorAction SilentlyContinue

Get-NetAdapter -Physical -ErrorAction SilentlyContinue | ForEach-Object {
    Disable-NetAdapterBinding -Name $_.Name -ComponentId ms_tcpip6 -ErrorAction SilentlyContinue
}

$rt = Find-NetRoute -RemoteIPAddress 149.154.166.110 -ErrorAction SilentlyContinue | Select-Object -First 1
Write-Host "Route to Telegram -> $($rt.InterfaceAlias)"

foreach ($t in @(
        @{ n = 'Cloudflare'; u = 'https://1.1.1.1' },
        @{ n = 'Telegram'; u = 'https://api.telegram.org' },
        @{ n = 'Yandex'; u = 'https://ya.ru' }
    )) {
    try {
        $r = Invoke-WebRequest -Uri $t.u -TimeoutSec 15 -UseBasicParsing
        Write-Host "$($t.n): $($r.StatusCode) OK" -ForegroundColor Green
    } catch {
        Write-Host "$($t.n): FAIL" -ForegroundColor Red
    }
}

Write-Host ''
Write-Host 'Restart Telegram Desktop. Web: https://web.telegram.org' -ForegroundColor Cyan
Read-Host 'Press Enter'
