@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Pasang Node.js 24 terlebih dahulu & pause & exit /b 1)
node coba.mjs
pause
