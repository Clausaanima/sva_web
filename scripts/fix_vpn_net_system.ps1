Disable-NetAdapter -Name 'Hamachi' -Confirm:$false -ErrorAction SilentlyContinue
Disable-NetAdapter -Name 'Radmin VPN' -Confirm:$false -ErrorAction SilentlyContinue
Stop-Service Hamachi2Svc -Force -ErrorAction SilentlyContinue
"done $(Get-Date)" | Out-File c:\webSva\vpn_clients\fix_net_result.txt
