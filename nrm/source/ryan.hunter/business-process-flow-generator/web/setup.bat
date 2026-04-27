@echo off
REM Business Process Flow Generator - Phase 2 Web UI Setup
REM Run this script to set up and start the application

setlocal enabledelayedexpansion

echo.
echo ╔════════════════════════════════════════════════════════════╗
echo ║ Business Process Flow Generator - Phase 2 Setup            ║
echo ╚════════════════════════════════════════════════════════════╝
echo.

REM Check Node.js
echo Checking Node.js installation...
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Node.js is not installed or not in PATH
    echo.
    echo 📥 Installing Node.js 20+:
    echo    1. Visit: https://nodejs.org/
    echo    2. Download: Node.js 20 LTS
    echo    3. Run installer (choose: Add to PATH)
    echo    4. Restart this terminal after installation
    echo.
    pause
    exit /b 1
) else (
    for /f "tokens=*" %%i in ('node --version') do set NODE_VER=%%i
    echo ✓ Node.js !NODE_VER! found
)

REM Check Python
echo Checking Python installation...
python --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Python is not installed or not in PATH
    echo.
    echo 📥 Installing Python 3.11+:
    echo    1. Visit: https://www.python.org/downloads/
    echo    2. Download: Python 3.11+ 
    echo    3. Run installer (choose: Add to PATH)
    echo    4. Restart this terminal after installation
    echo.
    pause
    exit /b 1
) else (
    for /f "tokens=*" %%i in ('python --version') do set PY_VER=%%i
    echo ✓ !PY_VER! found
)

echo.
echo 📦 Installing dependencies...
echo.

REM Backend
echo [1/2] Backend (Express + SQLite)...
cd /d "%~dp0backend"
call npm install
if errorlevel 1 (
    echo ❌ Backend npm install failed
    pause
    exit /b 1
)

REM Frontend
echo.
echo [2/2] Frontend (React + Vite)...
cd /d "%~dp0frontend"
call npm install
if errorlevel 1 (
    echo ❌ Frontend npm npm install failed
    pause
    exit /b 1
)

echo.
echo ╔════════════════════════════════════════════════════════════╗
echo ║ ✓ Setup Complete!                                          ║
echo ╚════════════════════════════════════════════════════════════╝
echo.
echo 🚀 To run the application:
echo.
echo    1. Terminal 1 (Backend):
echo       cd web\backend
echo       npm start
echo.
echo    2. Terminal 2 (Frontend):
echo       cd web\frontend
echo       npm start
echo.
echo    3. Open browser:
echo       http://localhost:3000
echo.
echo ℹ️  Backend: http://localhost:5000
echo ℹ️  Frontend: http://localhost:3000
echo.

pause
