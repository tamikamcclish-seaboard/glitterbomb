@echo off
cd /d "%~dp0"

if not exist ".venv" (
    echo Creating virtual environment...
    python -m venv .venv
)

call .venv\Scripts\activate.bat
pip install -q -r requirements.txt

echo.
echo =========================================
echo   Hack-a-Thon starting on LAN
echo =========================================
echo.

streamlit run app.py --server.address 0.0.0.0 --server.headless true
