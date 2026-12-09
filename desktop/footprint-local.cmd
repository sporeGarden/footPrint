@echo off
REM FootPrint TRUE LOCAL ? offline exe ? no internet required ? LAN optional via --lan
cd /d "%~dp0.."
set FOOTPRINT_TRUE_LOCAL=1
set FOOTPRINT_OFFLINE=1
"node_modules\electron\dist\electron.exe" desktop\main.mjs %*
