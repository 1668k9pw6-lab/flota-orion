@echo off
chcp 65001 >nul
title COMANDANTE ORION
cd /d "%~dp0"

set "EXE=%~dp0node_modules\electron\dist\electron.exe"
if not exist "%EXE%" (
  echo.
  echo  No encuentro Electron en node_modules.
  echo  Abre una terminal en esta carpeta y ejecuta:  npm install
  echo.
  pause
  exit /b 1
)

start "" "%EXE%" "%~dp0comandante-app"
exit /b 0
