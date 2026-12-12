@echo off
REM Double-clic pour lancer le projet (contourne la politique d'execution PowerShell)
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0lancer.ps1" %*
pause
