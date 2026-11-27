@echo off
title Skyline Sprint - Local Server
cd /d "%~dp0"
echo Starting Skyline Sprint at http://127.0.0.1:8080 ...
start "" "http://127.0.0.1:8080"
"%LOCALAPPDATA%\Programs\Python\Python314\python.exe" -m http.server 8080 --bind 127.0.0.1
if errorlevel 1 (
  python -m http.server 8080 --bind 127.0.0.1
)
pause
