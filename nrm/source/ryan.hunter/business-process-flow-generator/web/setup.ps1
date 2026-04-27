# Business Process Flow Generator - Phase 2 Web UI Setup
# PowerShell version (Windows)
# Usage: .\setup.ps1

param(
    [switch]$SkipNodeCheck = $false,
    [switch]$SkipPythonCheck = $false
)

Write-Host ""
Write-Host "╔════════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║ Business Process Flow Generator - Phase 2 Setup            ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

# Check Node.js
if (-not $SkipNodeCheck) {
    Write-Host "Checking Node.js installation..." -ForegroundColor Yellow
    try {
        $nodeVer = node --version
        Write-Host "✓ Node.js $nodeVer found" -ForegroundColor Green
    }
    catch {
        Write-Host "❌ Node.js is not installed or not in PATH" -ForegroundColor Red
        Write-Host ""
        Write-Host "📥 Installing Node.js 20+:" -ForegroundColor Yellow
        Write-Host "   1. Visit: https://nodejs.org/" -ForegroundColor White
        Write-Host "   2. Download: Node.js 20 LTS" -ForegroundColor White
        Write-Host "   3. Run installer (choose: Add to PATH)" -ForegroundColor White
        Write-Host "   4. Restart PowerShell after installation" -ForegroundColor White
        Write-Host ""
        Read-Host "Press Enter to exit"
        exit 1
    }
}

# Check Python
if (-not $SkipPythonCheck) {
    Write-Host "Checking Python installation..." -ForegroundColor Yellow
    try {
        $pythonVer = python --version
        Write-Host "✓ $pythonVer found" -ForegroundColor Green
    }
    catch {
        Write-Host "❌ Python is not installed or not in PATH" -ForegroundColor Red
        Write-Host ""
        Write-Host "📥 Installing Python 3.11+:" -ForegroundColor Yellow
        Write-Host "   1. Visit: https://www.python.org/downloads/" -ForegroundColor White
        Write-Host "   2. Download: Python 3.11+" -ForegroundColor White
        Write-Host "   3. Run installer (choose: Add to PATH)" -ForegroundColor White
        Write-Host "   4. Restart PowerShell after installation" -ForegroundColor White
        Write-Host ""
        Read-Host "Press Enter to exit"
        exit 1
    }
}

Write-Host ""
Write-Host "📦 Installing dependencies..." -ForegroundColor Cyan
Write-Host ""

# Backend
$backendPath = Join-Path $PSScriptRoot "backend"
if (Test-Path $backendPath) {
    Write-Host "[1/2] Backend (Express + SQLite)..." -ForegroundColor Yellow
    Push-Location $backendPath
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Backend npm install failed" -ForegroundColor Red
        Read-Host "Press Enter to exit"
        exit 1
    }
    Pop-Location
}

# Frontend
$frontendPath = Join-Path $PSScriptRoot "frontend"
if (Test-Path $frontendPath) {
    Write-Host ""
    Write-Host "[2/2] Frontend (React + Vite)..." -ForegroundColor Yellow
    Push-Location $frontendPath
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Frontend npm install failed" -ForegroundColor Red
        Read-Host "Press Enter to exit"
        exit 1
    }
    Pop-Location
}

Write-Host ""
Write-Host "╔════════════════════════════════════════════════════════════╗" -ForegroundColor Green
Write-Host "║ ✓ Setup Complete!                                          ║" -ForegroundColor Green
Write-Host "╚════════════════════════════════════════════════════════════╝" -ForegroundColor Green
Write-Host ""
Write-Host "🚀 To run the application:" -ForegroundColor Cyan
Write-Host ""
Write-Host "   1. Terminal 1 (Backend):" -ForegroundColor White
Write-Host "      cd web\backend" -ForegroundColor Gray
Write-Host "      npm start" -ForegroundColor Gray
Write-Host ""
Write-Host "   2. Terminal 2 (Frontend):" -ForegroundColor White
Write-Host "      cd web\frontend" -ForegroundColor Gray
Write-Host "      npm start" -ForegroundColor Gray
Write-Host ""
Write-Host "   3. Open in browser:" -ForegroundColor White
Write-Host "      http://localhost:3000" -ForegroundColor Gray
Write-Host ""
Write-Host "ℹ️  Backend: http://localhost:5000" -ForegroundColor Cyan
Write-Host "ℹ️  Frontend: http://localhost:3000" -ForegroundColor Cyan
Write-Host ""

Read-Host "Press Enter to exit"
