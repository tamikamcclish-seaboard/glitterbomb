@echo off
title LegalLens v1.0
cd /d "%~dp0"

:: Check if .env exists
if not exist ".env" (
    echo.
    echo   ERROR: .env file not found.
    echo   Run setup.bat first, or create .env with:
    echo   ANTHROPIC_API_KEY=sk-ant-your-key-here
    echo.
    pause
    exit /b 1
)

:: Kill any existing process on port 3000
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000 " ^| findstr "LISTENING" 2^>nul') do (
    taskkill /f /pid %%a >nul 2>&1
)

:: Start the server using bundled node.exe
echo.
echo   Starting LegalLens server...
echo   (Keep this window open while using LegalLens in Word)
echo   (Press Ctrl+C to stop)
echo.
"%~dp0node.exe" "%~dp0server.js"

:: If server exits, pause so user can see the error
echo.
echo   Server stopped.
pause
