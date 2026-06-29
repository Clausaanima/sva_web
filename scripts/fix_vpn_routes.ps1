# Add Telegram routes via AmneziaVPN (run as Administrator)
$ErrorActionPreference = 'Continue'

# Disable Radmin
Disable-NetAdapter -Name 'Radmin VPN' -Confirm:$false -ErrorAction SilentlyContinue

$awg = Get-NetAdapter -Name 'AmneziaVPN' -ErrorAction SilentlyContinue
if (-not $awg -or $awg.Status -ne 'Up') {
    Write-Host "ERROR: AmneziaVPN not connected. Open AmneziaVPN and click Connect first."
    exit 1
}

$ifIndex = $awg.ifIndex
Write-Host "AmneziaVPN ifIndex=$ifIndex IP=$(Get-NetIPAddress -InterfaceIndex $ifIndex -AddressFamily IPv4 | Select-Object -ExpandProperty IPAddress)"

# Telegram / Meta CDN ranges (IPv4)
$prefixes = @(
    '149.154.0.0/16',
    '91.108.0.0/16',
    '95.161.64.0/20',
    '185.76.151.0/24'
)

foreach ($p in $prefixes) {
    $existing = Get-NetRoute -DestinationPrefix $p -InterfaceIndex $ifIndex -ErrorAction SilentlyContinue
    if ($existing) {
        Write-Host "Route exists: $p"
        continue
    }
    try {
        New-NetRoute -DestinationPrefix $p -InterfaceIndex $ifIndex -RouteMetric 1 -ErrorAction Stop | Out-Null
        Write-Host "Added route: $p"
    } catch {
        # fallback: route.exe
        $parts = $p.Split('/')
        $ip = $parts[0]
        $bits = [int]$parts[1]
        $mask = ([uint32]([math]::Pow(2, 32) - [math]::Pow(2, 32 - $bits))).ToString()
        # convert mask to dotted decimal
        $u = [uint32]$mask
        $m = "$(([byte]($u -shr 24))).$(([byte]($u -shr 16))).$(([byte]($u -shr 8))).$([byte]$u)"
        cmd /c "route add $ip mask $m 0.0.0.0 metric 1 if $ifIndex" 2>$null
        Write-Host "Added route (route.exe): $p"
    }
}

$r = Find-NetRoute -RemoteIPAddress 149.154.166.110 -ErrorAction SilentlyContinue | Select-Object -First 1
Write-Host "Route check 149.154.166.110 -> Interface: $($r.InterfaceAlias)"

try {
    $r81 = Invoke-WebRequest -Uri 'https://api.telegram.org' -TimeoutSec 10 -UseBasicParsing
    Write-Host "Telegram HTTPS: $($r81.StatusCode)"
} catch {
    Write-Host "Telegram HTTPS failed: $($_.Exception.Message)"
}
