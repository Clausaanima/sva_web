$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent
$python = Join-Path $root "site\backend\.venv\Scripts\python.exe"
$script = Join-Path $root "scripts\sync-1c-order-responses.py"

if (-not (Test-Path $python)) {
    throw "Python venv not found: $python"
}

if (-not (Test-Path $script)) {
    throw "Sync script not found: $script"
}

& $python $script --watch
