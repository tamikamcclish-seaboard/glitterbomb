@echo off
setlocal enabledelayedexpansion
title LegalLens v1.0 — Setup
cd /d "%~dp0"

echo.
echo   ========================================================
echo      LegalLens v1.0 — Setup
echo   ========================================================
echo.

:: ── Step 1: Verify node.exe ────────────────────────────────
echo   [1/3] Checking Node.js...
if exist "%~dp0node.exe" (
    for /f "tokens=*" %%v in ('"%~dp0node.exe" --version 2^>nul') do set NODEVER=%%v
    echo          Found bundled Node.js !NODEVER!
) else (
    echo          ERROR: node.exe not found in this folder.
    echo          Re-extract the zip or download Node.js from https://nodejs.org
    echo.
    pause
    exit /b 1
)

:: ── Step 2: Configure API key ──────────────────────────────
echo   [2/3] Configuring API key...
if exist "%~dp0.env" (
    echo          .env already exists. Skipping.
) else (
    echo.
    set /p APIKEY="         Enter your Anthropic API key (sk-ant-...): "
    if "!APIKEY!"=="" (
        echo          WARNING: No key entered.
        echo          Create .env manually with: ANTHROPIC_API_KEY=sk-ant-your-key-here
    ) else (
        echo ANTHROPIC_API_KEY=!APIKEY!> "%~dp0.env"
        echo          API key saved to .env
    )
)

:: ── Step 3: Register add-in in Word ────────────────────────
echo   [3/3] Registering add-in in Word...
set MANIFEST=%~dp0manifest.xml
set REGPATH=HKCU\SOFTWARE\Microsoft\Office\16.0\Wef\Developer
set ADDINID=a1b2c3d4-e5f6-7890-abcd-ef1234567890

:: Create registry key if needed
reg add "%REGPATH%" /f >nul 2>&1

:: Set manifest path
reg add "%REGPATH%" /v "%ADDINID%" /t REG_SZ /d "%MANIFEST%" /f >nul 2>&1
echo          Add-in registered.

:: ── Step 4: Install HTTPS certs (if needed) ────────────────
echo.
echo   Checking HTTPS certificates...
set CERTFILE=%USERPROFILE%\.office-addin-dev-certs\localhost.crt
if exist "%CERTFILE%" (
    echo          Certificates already installed.
) else (
    echo          Installing dev certificates...
    echo          (You may see a Windows security prompt — click Yes)
    "%~dp0node.exe" "%~dp0node_modules\office-addin-dev-certs\cli.js" install --days 365 >nul 2>&1
    if exist "%CERTFILE%" (
        echo          Certificates installed.
    ) else (
        echo          WARNING: Could not auto-install certificates.
        echo          The server may fall back to HTTP mode.
        echo          To fix manually, install Node.js globally and run:
        echo          npx office-addin-dev-certs install --days 365
    )
)

:: ── Done ────────────────────────────────────────────────────
echo.
echo   ========================================================
echo      Setup complete!
echo.
echo      Next steps:
echo      1. Double-click Start-LegalLens.bat
echo      2. Open Word — look for LegalLens in the ribbon
echo   ========================================================
echo.
pause
