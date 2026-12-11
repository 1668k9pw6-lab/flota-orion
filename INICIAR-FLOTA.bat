@echo off
chcp 65001 >nul
title BASE AURORA - Flota ORION
cd /d "%~dp0"

where node >nul 2>&1
if errorlevel 1 (
  echo.
  echo   Falta Node.js. Instalalo desde https://nodejs.org
  echo.
  pause
  exit /b 1
)

if not exist ".env" if exist ".env.publico" copy ".env.publico" ".env" >nul

echo.
echo   Iniciando BASE AURORA...
echo   No cierres esta ventana: si la cierras, se cae el servidor.
echo.

start "" /min cmd /c "timeout /t 3 >nul & start http://127.0.0.1:4719/"

node servidor.js

echo.
echo   El servidor se detuvo.
pause
