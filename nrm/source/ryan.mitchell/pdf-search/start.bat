@echo off
title Meridian
cd /d "%~dp0"

if not exist "venv\Scripts\activate.bat" (
    echo  Meridian has not been set up yet.
    echo  Running setup.bat first...
    echo.
    call setup.bat
    if %ERRORLEVEL% neq 0 exit /b 1
)

call venv\Scripts\activate.bat
start "" http://localhost:8501
streamlit run app.py
