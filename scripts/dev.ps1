$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw "Node.js 20+ é obrigatório." }
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) { throw "npm é obrigatório." }
$PythonCommand = if ($env:W3LABS_PYTHON) { $env:W3LABS_PYTHON } else { "python" }
if (-not (Get-Command $PythonCommand -ErrorAction SilentlyContinue)) { throw "Python 3.12+ é obrigatório." }

node scripts/install-backend.js
if (-not (Test-Path node_modules)) { npm install }
if (-not (Test-Path frontend/node_modules)) { npm install --prefix frontend }

$backendProcess = $null
$frontendProcess = $null
try {
    $backendHealthy = $false
    try { $backendHealthy = (Invoke-RestMethod "http://127.0.0.1:8765/api/health" -TimeoutSec 2).status -eq "ok" } catch {}
    if (-not $backendHealthy) {
        $PythonExe = Join-Path $Root "backend/.venv/Scripts/python.exe"
        $backendProcess = Start-Process -FilePath $PythonExe -ArgumentList @("-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8765", "--reload") -WorkingDirectory (Join-Path $Root "backend") -PassThru
    }

    $frontendHealthy = $false
    try { $frontendHealthy = (Invoke-WebRequest "http://127.0.0.1:5173" -UseBasicParsing -TimeoutSec 2).StatusCode -eq 200 } catch {}
    if (-not $frontendHealthy) {
        $frontendProcess = Start-Process -FilePath "node" -ArgumentList @("frontend/node_modules/vite/bin/vite.js", "--host", "127.0.0.1", "--port", "5173", "--strictPort") -WorkingDirectory $Root -PassThru
    }

    for ($attempt = 0; $attempt -lt 60; $attempt++) {
        try {
            $health = Invoke-RestMethod "http://127.0.0.1:8765/api/health" -TimeoutSec 2
            $page = Invoke-WebRequest "http://127.0.0.1:5173" -UseBasicParsing -TimeoutSec 2
            if ($health.status -eq "ok" -and $page.StatusCode -eq 200) { break }
        } catch {}
        Start-Sleep -Milliseconds 500
    }

    $env:W3LABS_BACKEND_EXTERNAL = "1"
    $env:W3LABS_DEV_MODE = "1"
    & (Join-Path $Root "node_modules/.bin/electron.cmd") $Root
}
finally {
    if ($frontendProcess -and -not $frontendProcess.HasExited) { taskkill /PID $frontendProcess.Id /T /F | Out-Null }
    if ($backendProcess -and -not $backendProcess.HasExited) { taskkill /PID $backendProcess.Id /T /F | Out-Null }
}
