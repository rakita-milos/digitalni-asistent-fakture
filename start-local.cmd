@echo off
rem Naplatko — lokalno okruženje jednim dvoklikom.
rem Pokreće start-local.ps1 uz zaobiđenu execution policy (skripte su na Windowsu često blokirane).
rem Zaustavljanje: start-local.cmd -Stop
setlocal
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-local.ps1" %*
if "%~1"=="" (
  echo.
  echo Prozor drzi otvoren dok testiras - zatvaranjem se zaustavljaju API, worker i web.
  pause
)
endlocal
