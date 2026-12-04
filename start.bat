@echo off
cd /d "%~dp0"
echo Starting Portfolio Server at http://localhost:3000/

where node >nul 2>nul
if %errorlevel% equ 0 (
    if not defined PORTFOLIO_NO_OPEN start "" "http://localhost:3000/"
    node server.js
    goto :end
)

where python >nul 2>nul
if %errorlevel% equ 0 (
    echo Node.js not found on PATH. Starting with Python HTTP server...
    if not defined PORTFOLIO_NO_OPEN start "" "http://localhost:3000/"
    python -m http.server 3000
    goto :end
)

where py >nul 2>nul
if %errorlevel% equ 0 (
    echo Node.js not found on PATH. Starting with Python launcher...
    if not defined PORTFOLIO_NO_OPEN start "" "http://localhost:3000/"
    py -m http.server 3000
    goto :end
)

echo Error: Neither Node.js nor Python was found on PATH.
echo Please install Node.js or Python 3 to serve the portfolio locally.

:end
pause
