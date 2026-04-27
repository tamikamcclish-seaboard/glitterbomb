@echo off
setlocal enabledelayedexpansion
title Meridian - Setup
cd /d "%~dp0"

echo.
echo  ========================================
echo    Meridian - Automated Setup
echo  ========================================
echo.

:: ──────────────────────────────────────────────
:: 1. Check / Install Python
:: ──────────────────────────────────────────────
echo [1/5] Checking for Python...

:: Try common python commands
set "PYTHON_CMD="
where python >nul 2>&1
if %ERRORLEVEL% equ 0 (
    :: Make sure it's real Python, not the Windows Store stub
    python --version >nul 2>&1
    if %ERRORLEVEL% equ 0 (
        set "PYTHON_CMD=python"
    )
)
if not defined PYTHON_CMD (
    where python3 >nul 2>&1
    if %ERRORLEVEL% equ 0 (
        set "PYTHON_CMD=python3"
    )
)
if not defined PYTHON_CMD (
    where py >nul 2>&1
    if %ERRORLEVEL% equ 0 (
        set "PYTHON_CMD=py"
    )
)

if defined PYTHON_CMD (
    for /f "tokens=2 delims= " %%v in ('!PYTHON_CMD! --version 2^>^&1') do set "PY_VER=%%v"
    echo   [OK] Python !PY_VER! found ^(!PYTHON_CMD!^)
) else (
    echo   [!!] Python not found. Installing Python...
    echo.
    call :install_python
    if %ERRORLEVEL% neq 0 (
        echo   [ERROR] Python installation failed. Please install manually:
        echo           https://www.python.org/downloads/
        echo           IMPORTANT: Check "Add Python to PATH" during install.
        pause
        exit /b 1
    )
    :: Refresh PATH after install
    call :refresh_path
    set "PYTHON_CMD=python"
    for /f "tokens=2 delims= " %%v in ('python --version 2^>^&1') do set "PY_VER=%%v"
    echo   [OK] Python !PY_VER! installed successfully.
)

:: Verify minimum version (3.10+)
for /f "tokens=1,2 delims=." %%a in ("!PY_VER!") do (
    set "PY_MAJOR=%%a"
    set "PY_MINOR=%%b"
)
if !PY_MAJOR! lss 3 (
    echo   [ERROR] Python 3.10+ required, found !PY_VER!
    pause
    exit /b 1
)
if !PY_MAJOR! equ 3 if !PY_MINOR! lss 10 (
    echo   [ERROR] Python 3.10+ required, found !PY_VER!
    pause
    exit /b 1
)
echo.

:: ──────────────────────────────────────────────
:: 2. Check / Install Tesseract OCR
:: ──────────────────────────────────────────────
echo [2/5] Checking for Tesseract OCR...

set "TESS_FOUND="
set "TESS_PATHS=C:\Program Files\Tesseract-OCR\tesseract.exe;C:\Program Files (x86)\Tesseract-OCR\tesseract.exe;%LOCALAPPDATA%\Programs\Tesseract-OCR\tesseract.exe;%LOCALAPPDATA%\Tesseract-OCR\tesseract.exe"

for %%p in ("%TESS_PATHS:;=" "%") do (
    if exist %%~p (
        set "TESS_FOUND=%%~p"
    )
)

:: Also check PATH
if not defined TESS_FOUND (
    where tesseract >nul 2>&1
    if %ERRORLEVEL% equ 0 (
        set "TESS_FOUND=tesseract"
    )
)

if defined TESS_FOUND (
    echo   [OK] Tesseract found: !TESS_FOUND!
) else (
    echo   [!!] Tesseract OCR not found. Installing...
    echo.
    call :install_tesseract
    if %ERRORLEVEL% neq 0 (
        echo   [WARNING] Tesseract installation failed.
        echo             Text-based PDFs will still work fine.
        echo             For scanned PDF support, install manually:
        echo             https://github.com/UB-Mannheim/tesseract/wiki
        echo.
    ) else (
        echo   [OK] Tesseract OCR installed successfully.
    )
)
echo.

:: ──────────────────────────────────────────────
:: 3. Create virtual environment
:: ──────────────────────────────────────────────
echo [3/5] Setting up Python virtual environment...

if exist "venv\Scripts\activate.bat" (
    echo   [OK] Virtual environment already exists.
) else (
    !PYTHON_CMD! -m venv venv
    if %ERRORLEVEL% neq 0 (
        echo   [ERROR] Failed to create virtual environment.
        pause
        exit /b 1
    )
    echo   [OK] Virtual environment created.
)
echo.

:: ──────────────────────────────────────────────
:: 4. Install Python dependencies
:: ──────────────────────────────────────────────
echo [4/5] Installing Python dependencies...

call venv\Scripts\activate.bat
pip install --upgrade pip --quiet >nul 2>&1
pip install -r requirements.txt --quiet
if %ERRORLEVEL% neq 0 (
    echo   [ERROR] Failed to install dependencies. Check requirements.txt.
    pause
    exit /b 1
)
echo   [OK] All Python packages installed.
echo.

:: ──────────────────────────────────────────────
:: 5. Verify installation
:: ──────────────────────────────────────────────
echo [5/5] Verifying installation...

:: Check core imports
venv\Scripts\python.exe -c "import streamlit; import fitz; import pytesseract; import openpyxl; print('All imports OK')" 2>nul
if %ERRORLEVEL% neq 0 (
    echo   [WARNING] Some packages may not have installed correctly.
    echo             The app may still work for text-based PDFs.
) else (
    echo   [OK] All packages verified.
)

:: Check Tesseract post-install
set "TESS_CHECK="
for %%p in ("%TESS_PATHS:;=" "%") do (
    if exist %%~p set "TESS_CHECK=%%~p"
)
if not defined TESS_CHECK (
    where tesseract >nul 2>&1
    if %ERRORLEVEL% equ 0 set "TESS_CHECK=tesseract"
)
if defined TESS_CHECK (
    echo   [OK] Tesseract OCR: !TESS_CHECK!
) else (
    echo   [!!] Tesseract not detected. OCR for scanned PDFs will be unavailable.
)

echo.
echo  ========================================
echo    Setup Complete!
echo  ========================================
echo.
echo  To start Meridian, double-click:
echo    start.bat
echo.
echo  Or run from a terminal:
echo    venv\Scripts\activate
echo    streamlit run app.py
echo.
pause
exit /b 0


:: ====================================================================
:: SUBROUTINES
:: ====================================================================

:: ─── Install Python via winget (preferred) or direct download ───────
:install_python
echo   Attempting Python install via winget...
where winget >nul 2>&1
if %ERRORLEVEL% equ 0 (
    winget install Python.Python.3.13 --accept-package-agreements --accept-source-agreements --silent
    if %ERRORLEVEL% equ 0 (
        echo   Python installed via winget.
        exit /b 0
    )
    echo   winget install failed, trying direct download...
)

echo   Downloading Python installer...
set "PY_INSTALLER=%TEMP%\python-installer.exe"
set "PY_URL=https://www.python.org/ftp/python/3.13.2/python-3.13.2-amd64.exe"

:: Try PowerShell download
powershell -NoProfile -Command "try { [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; Invoke-WebRequest -Uri '%PY_URL%' -OutFile '%PY_INSTALLER%' -UseBasicParsing } catch { exit 1 }"
if %ERRORLEVEL% neq 0 (
    :: Try curl as fallback
    curl -L -o "%PY_INSTALLER%" "%PY_URL%" 2>nul
    if %ERRORLEVEL% neq 0 (
        echo   [ERROR] Could not download Python installer.
        exit /b 1
    )
)

echo   Running Python installer (silent, adds to PATH)...
"%PY_INSTALLER%" /quiet InstallAllUsers=0 PrependPath=1 Include_test=0 Include_launcher=1
set "INSTALL_RESULT=%ERRORLEVEL%"

:: Clean up installer
del "%PY_INSTALLER%" 2>nul

if %INSTALL_RESULT% neq 0 (
    echo   [ERROR] Python installer returned error code %INSTALL_RESULT%.
    exit /b 1
)
exit /b 0


:: ─── Install Tesseract OCR via winget or direct download ────────────
:install_tesseract
echo   Attempting Tesseract install via winget...
where winget >nul 2>&1
if %ERRORLEVEL% equ 0 (
    winget install UB-Mannheim.TesseractOCR --accept-package-agreements --accept-source-agreements --silent
    if %ERRORLEVEL% equ 0 (
        echo   Tesseract installed via winget.
        exit /b 0
    )
    echo   winget install failed, trying direct download...
)

echo   Downloading Tesseract installer...
set "TESS_INSTALLER=%TEMP%\tesseract-installer.exe"
set "TESS_URL=https://github.com/UB-Mannheim/tesseract/releases/download/v5.5.0.20241111/tesseract-ocr-w64-setup-5.5.0.20241111.exe"

powershell -NoProfile -Command "try { [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; Invoke-WebRequest -Uri '%TESS_URL%' -OutFile '%TESS_INSTALLER%' -UseBasicParsing } catch { exit 1 }"
if %ERRORLEVEL% neq 0 (
    curl -L -o "%TESS_INSTALLER%" "%TESS_URL%" 2>nul
    if %ERRORLEVEL% neq 0 (
        echo   [ERROR] Could not download Tesseract installer.
        exit /b 1
    )
)

echo   Running Tesseract installer (silent)...
"%TESS_INSTALLER%" /S
set "INSTALL_RESULT=%ERRORLEVEL%"

:: Clean up installer
del "%TESS_INSTALLER%" 2>nul

if %INSTALL_RESULT% neq 0 (
    echo   [ERROR] Tesseract installer returned error code %INSTALL_RESULT%.
    exit /b 1
)
exit /b 0


:: ─── Refresh PATH from registry after new installs ──────────────────
:refresh_path
echo   Refreshing PATH...
for /f "tokens=2*" %%a in ('reg query "HKCU\Environment" /v PATH 2^>nul') do set "USER_PATH=%%b"
for /f "tokens=2*" %%a in ('reg query "HKLM\SYSTEM\CurrentControlSet\Control\Session Manager\Environment" /v PATH 2^>nul') do set "SYS_PATH=%%b"
set "PATH=!USER_PATH!;!SYS_PATH!"
exit /b 0
