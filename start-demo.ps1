param(
    [string]$ProjectRoot = $PSScriptRoot
)

$backendPath = Join-Path $ProjectRoot 'backend'
$frontendPath = Join-Path $ProjectRoot 'frontend'
$backendPython = Join-Path $backendPath 'venv\Scripts\python.exe'

if (-not (Test-Path $backendPython)) {
    throw 'Backend virtual environment not found. Create backend\venv first with Python 3.12 and install dependencies.'
}

Start-Process powershell -ArgumentList @(
    '-NoExit',
    '-Command',
    "Set-Location '$backendPath'; & '$backendPython' -m uvicorn main:app --port 8000"
)

Start-Process powershell -ArgumentList @(
    '-NoExit',
    '-Command',
    "Set-Location '$frontendPath'; npm run dev"
)
