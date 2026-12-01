@echo off
rem Double-click this file to play Sound Play on this computer.
rem It starts a tiny local web server (the app cannot run from a double-clicked index.html)
rem and opens the game in your browser. Keep the black window open while playing.
title Sound Play
cd /d "%~dp0"

set "PY="
where py >nul 2>nul && set "PY=py"
if not defined PY where python >nul 2>nul && set "PY=python"
if not defined PY (
  echo.
  echo Python is needed to run Sound Play on this computer.
  echo Install it free from https://www.python.org/downloads/ and tick "Add python.exe to PATH".
  echo.
  pause
  exit /b 1
)

start "" powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 2; Start-Process 'http://localhost:8000'"
echo.
echo   Sound Play is running at  http://localhost:8000
echo   Keep this window open while playing. Close it to stop.
echo.
%PY% -m http.server 8000
