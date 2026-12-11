@echo off
chcp 65001 >nul
title Permitir acceso desde el movil
cd /d "%~dp0"

net session >nul 2>&1
if errorlevel 1 (
  echo Pidiendo permisos de administrador...
  powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b
)

echo.
echo   Abriendo el puerto 4719 para la red local...
powershell -NoProfile -ExecutionPolicy Bypass -Command "try { New-NetFirewallRule -DisplayName 'Base Aurora 4719' -Direction Inbound -Protocol TCP -LocalPort 4719 -Action Allow -Profile Any -ErrorAction Stop | Out-Null; Write-Host '  Listo: puerto 4719 abierto.' -ForegroundColor Green } catch { Write-Host ('  Aviso: ' + $_.Exception.Message) -ForegroundColor Yellow }"

echo.
echo   Ahora abre el menu del engranaje en la app y entra a "Abrir en el movil".
echo.
pause
