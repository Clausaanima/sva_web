@echo off
setlocal EnableExtensions
chcp 65001 >nul
title SVA VPN - setup PC

set "TOOLS_DIR=%~dp0"
set "VPN_DIR=%~dp0..\\"
set "AMNEZIA=C:\Program Files\AmneziaVPN\AmneziaVPN.exe"
set "PS_FIX=%TOOLS_DIR%force_vpn_routes.ps1"

if "%~1"=="" goto menu

set "ARG=%~1"
if /I "%ARG%"=="desktop" goto desktop
if /I "%ARG%"=="d" goto desktop
if /I "%ARG%"=="full" goto desktop
goto user_num

:menu
if exist "%TOOLS_DIR%my_user.txt" (
    set /p ARG=<"%TOOLS_DIR%my_user.txt"
    call "%~f0" %ARG%
    exit /b %ERRORLEVEL%
)
echo.
echo  SVA VPN - profile for THIS PC
echo  -----------------------------
echo   D     = desktop (full tunnel, recommended)
echo   01-15 = user01-user15 (split, same as phone)
echo.
set /p ARG="Enter D or 01-15: "
if /I "%ARG%"=="D" set "ARG=desktop"
call "%~f0" %ARG%
exit /b %ERRORLEVEL%

:desktop
set "CONF=desktop.conf"
set "MODE=full"
set "EXPECT=10.9.9.17"
goto run

:user_num
set "N=%ARG%"
if "%N:~1%"=="" set "N=0%N%"
if "%N%" LSS "01" goto usage
if "%N%" GTR "15" goto usage
set "CONF=user%N%.conf"
set "MODE=split"
if "%N%"=="01" set "EXPECT=10.9.9.2"
if "%N%"=="02" set "EXPECT=10.9.9.3"
if "%N%"=="03" set "EXPECT=10.9.9.4"
if "%N%"=="04" set "EXPECT=10.9.9.5"
if "%N%"=="05" set "EXPECT=10.9.9.6"
if "%N%"=="06" set "EXPECT=10.9.9.7"
if "%N%"=="07" set "EXPECT=10.9.9.8"
if "%N%"=="08" set "EXPECT=10.9.9.9"
if "%N%"=="09" set "EXPECT=10.9.9.10"
if "%N%"=="10" set "EXPECT=10.9.9.11"
if "%N%"=="11" set "EXPECT=10.9.9.12"
if "%N%"=="12" set "EXPECT=10.9.9.13"
if "%N%"=="13" set "EXPECT=10.9.9.14"
if "%N%"=="14" set "EXPECT=10.9.9.15"
if "%N%"=="15" set "EXPECT=10.9.9.16"
goto run

:usage
echo Usage: setup_vpn_pc.bat [01-15 ^| desktop]
echo   Or create my_user.txt with one line: 03
pause
exit /b 1

:run
if not exist "%AMNEZIA%" (
    echo ERROR: Install AmneziaVPN from https://amnezia.org
    pause
    exit /b 1
)
if not exist "%VPN_DIR%%CONF%" (
    echo ERROR: File not found: %VPN_DIR%%CONF%
    pause
    exit /b 1
)

echo.
echo ============================================
echo  Config: %CONF%
echo  Mode:   %MODE%
echo ============================================
echo  Close HitVPN / Radmin from tray if open.
echo.
pause

echo [1/4] Stop other VPN...
taskkill /IM hitvpn.exe /F 2>nul
taskkill /IM RvRvpnGui.exe /F 2>nul
net stop RvControlSvc /y 2>nul
net stop Hamachi2Svc /y 2>nul
powershell -NoProfile -Command "Disable-NetAdapter -Name 'Hamachi','Radmin VPN' -Confirm:$false -ErrorAction SilentlyContinue"

echo [2/4] Firewall...
powershell -NoProfile -Command "$e='%AMNEZIA%'; New-NetFirewallRule -DisplayName 'AmneziaVPN In' -Direction Inbound -Program $e -Action Allow -Profile Any -ErrorAction SilentlyContinue | Out-Null; New-NetFirewallRule -DisplayName 'AmneziaVPN Out' -Direction Outbound -Program $e -Action Allow -Profile Any -ErrorAction SilentlyContinue | Out-Null"

echo [3/4] AmneziaVPN - import %CONF%, click CONNECT...
start "" "%AMNEZIA%" "%VPN_DIR%%CONF%"
timeout /t 25 /nobreak >nul

echo [4/4] Routes (UAC Yes)...
powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process powershell -Verb RunAs -Wait -ArgumentList '-NoProfile -ExecutionPolicy Bypass -File \"%PS_FIX%\" -Mode %MODE% -ExpectedIp %EXPECT%'"

echo Done.
pause
exit /b 0
