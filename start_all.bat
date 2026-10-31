@echo off
setlocal enabledelayedexpansion

cd /d "%~dp0"
title Human Motion Analyzer - Launcher

echo =====================================================================
echo                HUMAN MOTION ANALYZER - ALL SERVICES
echo =====================================================================
echo [*] Launching FastAPI Backend on http://127.0.0.1:8000 in a new window...
start "Human Motion Analyzer - Backend (Port 8000)" cmd /k "%~dp0start_backend.bat"

echo [*] Waiting 3 seconds for backend initialization...
timeout /t 3 /nobreak >nul

echo [*] Launching Vite Frontend on http://localhost:5173 in a new window...
start "Human Motion Analyzer - Frontend (Port 5173)" cmd /k "%~dp0start_frontend.bat"

echo [*] Waiting 3 seconds for Vite server...
timeout /t 3 /nobreak >nul

echo [*] Opening browser to http://localhost:5173 ...
start http://localhost:5173

echo =====================================================================
echo Both services are running in their respective command windows.
echo To stop the application, close the backend and frontend terminal windows.
echo =====================================================================
pause

