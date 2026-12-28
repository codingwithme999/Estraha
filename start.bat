@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Please install Node.js LTS from nodejs.org first & pause & exit /b)
if not exist node_modules call npm install
call npm start
pause
