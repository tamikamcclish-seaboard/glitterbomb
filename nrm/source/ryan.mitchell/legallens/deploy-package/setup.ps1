<# 
  LegalLens v1.0 — Automated Setup
  Run this script once to install dependencies, certificates, and register the add-in.
#>

$ErrorActionPreference = 'Stop'
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host ""
Write-Host "  ╔════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "  ║          LegalLens v1.0 — Setup                       ║" -ForegroundColor Cyan
Write-Host "  ╚════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

# ── Check Node.js ────────────────────────────────────────────
Write-Host "  [1/5] Checking Node.js..." -ForegroundColor Yellow
try {
    $nodeVersion = & node --version 2>&1
    Write-Host "         Found Node.js $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "         ERROR: Node.js is not installed." -ForegroundColor Red
    Write-Host "         Download it from https://nodejs.org" -ForegroundColor Red
    Write-Host ""
    Read-Host "  Press Enter to exit"
    exit 1
}

# ── Install npm dependencies ────────────────────────────────
Write-Host "  [2/5] Installing dependencies..." -ForegroundColor Yellow
Push-Location $scriptDir
try {
    & npm install --omit=dev 2>&1 | Out-Null
    Write-Host "         Dependencies installed." -ForegroundColor Green
} catch {
    Write-Host "         WARNING: npm install had issues. Trying again..." -ForegroundColor Yellow
    & npm install --omit=dev 2>&1
}
Pop-Location

# ── Install HTTPS certificates ──────────────────────────────
Write-Host "  [3/5] Setting up HTTPS certificates..." -ForegroundColor Yellow
$certDir = Join-Path $env:USERPROFILE ".office-addin-dev-certs"
$certFile = Join-Path $certDir "localhost.crt"

if (Test-Path $certFile) {
    Write-Host "         Certificates already exist. Skipping." -ForegroundColor Green
} else {
    Write-Host "         Installing dev certificates (you may see a security prompt)..." -ForegroundColor Yellow
    Push-Location $scriptDir
    & npx office-addin-dev-certs install --days 365 2>&1 | Out-Null
    Pop-Location
    if (Test-Path $certFile) {
        Write-Host "         Certificates installed." -ForegroundColor Green
    } else {
        Write-Host "         WARNING: Could not verify certificates. Server may fall back to HTTP." -ForegroundColor Yellow
    }
}

# ── Configure API key ───────────────────────────────────────
Write-Host "  [4/5] Configuring API key..." -ForegroundColor Yellow
$envFile = Join-Path $scriptDir ".env"

if (Test-Path $envFile) {
    Write-Host "         .env file already exists. Skipping." -ForegroundColor Green
} else {
    Write-Host ""
    $apiKey = Read-Host "         Enter your Anthropic API key (sk-ant-...)"
    if ($apiKey -and $apiKey.Length -gt 10) {
        "ANTHROPIC_API_KEY=$apiKey" | Out-File -FilePath $envFile -Encoding utf8 -NoNewline
        Write-Host "         API key saved to .env" -ForegroundColor Green
    } else {
        Write-Host "         WARNING: No key entered. Create .env manually with:" -ForegroundColor Yellow
        Write-Host "         ANTHROPIC_API_KEY=sk-ant-your-key-here" -ForegroundColor Yellow
    }
}

# ── Register add-in in Word ─────────────────────────────────
Write-Host "  [5/5] Registering add-in in Word..." -ForegroundColor Yellow
$manifestPath = Join-Path $scriptDir "manifest.xml"
$regPath = "HKCU:\SOFTWARE\Microsoft\Office\16.0\Wef\Developer"
$addinId = "a1b2c3d4-e5f6-7890-abcd-ef1234567890"

# Create registry key if it doesn't exist
if (-not (Test-Path $regPath)) {
    New-Item -Path $regPath -Force | Out-Null
}

# Set the manifest path
New-ItemProperty -Path $regPath -Name $addinId -Value $manifestPath -PropertyType String -Force | Out-Null
Write-Host "         Add-in registered at:" -ForegroundColor Green
Write-Host "         $manifestPath" -ForegroundColor Gray

# ── Done ─────────────────────────────────────────────────────
Write-Host ""
Write-Host "  ╔════════════════════════════════════════════════════════╗" -ForegroundColor Green
Write-Host "  ║   Setup complete!                                      ║" -ForegroundColor Green
Write-Host "  ║                                                        ║" -ForegroundColor Green
Write-Host "  ║   Next steps:                                          ║" -ForegroundColor Green
Write-Host "  ║   1. Double-click Start-LegalLens.bat                  ║" -ForegroundColor Green
Write-Host "  ║   2. Open Word — look for LegalLens in the ribbon      ║" -ForegroundColor Green
Write-Host "  ╚════════════════════════════════════════════════════════╝" -ForegroundColor Green
Write-Host ""
Read-Host "  Press Enter to close"
