@echo off
setlocal enabledelayedexpansion

cd /d "%~dp0"
title Human Motion Analyzer - Backend Server

echo =====================================================================
echo           HUMAN MOTION ANALYZER - BACKEND SERVICE
echo =====================================================================

REM Locate Python in .venv or system PATH
if exist ".venv\Scripts\python.exe" (
    set "PYTHON_EXE=.venv\Scripts\python.exe"
    echo [*] Using project virtual environment: .venv\Scripts\python.exe
) else if exist "venv\Scripts\python.exe" (
    set "PYTHON_EXE=venv\Scripts\python.exe"
    echo [*] Using project virtual environment: venv\Scripts\python.exe
) else (
    set "PYTHON_EXE=python"
    echo [!] No .venv detected. Falling back to system python.
)

REM Verify Python is accessible
"%PYTHON_EXE%" --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python was not found!
    echo Please install Python 3.11+ and create a virtual environment:
    echo   python -m venv .venv
    echo   .venv\Scripts\pip install -r requirements.txt
    pause
    exit /b 1
)

echo [*] Python verified:
"%PYTHON_EXE%" --version

echo [*] Starting FastAPI on http://127.0.0.1:8000 ...
echo [*] Interactive Swagger Docs: http://127.0.0.1:8000/docs
echo [*] Health Check URL:        http://127.0.0.1:8000/api/health
echo ---------------------------------------------------------------------

"%PYTHON_EXE%" -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
if errorlevel 1 (
    echo [ERROR] FastAPI backend encountered a fatal error during execution.
    pause
)

