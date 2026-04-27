@echo off
title ADO Reports for P2P
cd /d "%~dp0"

:menu
echo.
echo ========================================
echo   ADO Reports for OMS Transformation
echo ========================================
echo.
echo   1. Release / Deployment Summary
echo   2. Sprint Report
echo   3. Story-Centric Report
echo   4. Run All
echo   5. Exit
echo.
set /p choice="Pick a report (1-5): "

if "%choice%"=="1" goto release
if "%choice%"=="2" goto sprint
if "%choice%"=="3" goto story
if "%choice%"=="4" goto all
if "%choice%"=="5" exit /b
echo Invalid choice.
goto menu

:release
echo.
echo Running Release Report...
python ado_release_report.py
goto done

:sprint
echo.
echo Running Sprint Report...
python ado_sprint_report.py
goto done

:story
echo.
echo Running Story Report...
python ado_story_report.py
goto done

:all
echo.
echo Running all reports...
python ado_release_report.py
python ado_sprint_report.py
python ado_story_report.py
goto done

:done
echo.
echo Done!
pause
goto menu
