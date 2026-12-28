@echo off
cd /d "%~dp0.."
pwsh.exe -NoProfile -File ".\tools\play-village.ps1"
if errorlevel 1 pause
