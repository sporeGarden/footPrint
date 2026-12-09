@echo off
REM FootPrint desk — Jupiter CENTER · moons on real-AU rings (TRUE LOCAL)
REM Dive Flatland: footprint-ganymede.cmd --ganymede
cd /d "%~dp0.."
set FOOTPRINT_TRUE_LOCAL=1
set FOOTPRINT_OFFLINE=1
if /I "%~1"=="--ganymede" (
  set FOOTPRINT_SEAT=ganymede
  "node_modules\electron\dist\electron.exe" desktop\main.mjs --ganymede %*
) else (
  set FOOTPRINT_SEAT=jupiter
  "node_modules\electron\dist\electron.exe" desktop\main.mjs --jupiter %*
)