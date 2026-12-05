@echo off
echo ================================
echo  Alpha AI Desk - Local Setup
echo ================================

:: Check if Node.js is installed
node --version >nul 2>&1
IF ERRORLEVEL 1 (
    echo ERROR: Node.js is not installed.
    echo Please download and install it from: https://nodejs.org
    echo Then re-run this file.
    pause
    exit /b 1
)

echo Node.js found. Installing dependencies...
cd /d "%~dp0web" || exit /b 1
call npx --yes pnpm@10.34.9 install --frozen-lockfile || exit /b 1

echo.
echo Starting Alpha AI Desk...
echo Open your browser to: http://localhost:3000
echo Press Ctrl+C to stop.
echo.
call npx --yes pnpm@10.34.9 dev
pause
