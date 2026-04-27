@echo off
echo =============================================
echo  Business Process Flow Generator - Web UI
echo =============================================
echo.

cd /d "c:\Users\ryan.hunter\source\repos\business-process-flow-generator\web"

echo Starting server...
echo Open http://localhost:5000 in your browser
echo Press Ctrl+C to stop the server
echo.

"c:\Program Files\Python312\python.exe" app.py

echo.
echo Server stopped. Press any key to close...
pause >nul
