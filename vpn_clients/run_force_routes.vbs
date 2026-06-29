Set shell = CreateObject("Shell.Application")
shell.ShellExecute "powershell.exe", "-NoProfile -ExecutionPolicy Bypass -File c:\webSva\scripts\force_vpn_routes.ps1", "", "runas", 1
