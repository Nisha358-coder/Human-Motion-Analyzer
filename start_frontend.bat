@echo off
setlocal enabledelayedexpansion

cd /d "%~dp0frontend"
title Human Motion Analyzer - Frontend Dashboard

echo =====================================================================
echo           HUMAN MOTION ANALYZER - FRONTEND SERVICE
echo =====================================================================

REM Check for node_modules
if not exist "node_modules" (
    echo [*] node_modules not detected. Installing npm dependencies...
    call npm.cmd install
    if errorlevel 1 (
        echo [ERROR] Failed to install npm dependencies.
        pause
        exit /b 1
    )
)

echo [*] Starting Vite React development server on http://localhost:5173 ...
echo ---------------------------------------------------------------------

call npm.cmd run dev
if errorlevel 1 (
    echo [ERROR] Vite server exited with an error.
    pause
)

