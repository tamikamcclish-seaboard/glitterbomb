@echo off
title LegalLens — Uninstall
echo.
echo   ╔════════════════════════════════════════════════════════╗
echo   ║          LegalLens — Uninstall                         ║
echo   ╚════════════════════════════════════════════════════════╝
echo.

:: Remove registry entry
echo   Removing add-in registration from Word...
reg delete "HKCU\SOFTWARE\Microsoft\Office\16.0\Wef\Developer" /v "a1b2c3d4-e5f6-7890-abcd-ef1234567890" /f >nul 2>&1
if %errorlevel% equ 0 (
    echo   Registry entry removed.
) else (
    echo   Registry entry not found (already removed or never registered).
)

:: Kill server if running
echo   Stopping server if running...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000 " ^| findstr "LISTENING" 2^>nul') do (
    taskkill /f /pid %%a >nul 2>&1
)

echo.
echo   Uninstall complete.
echo   You can now delete this folder.
echo   Restart Word to remove LegalLens from the ribbon.
echo.
pause
