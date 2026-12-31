@echo off
cd /d "%~dp0"
node install.mjs %*
if errorlevel 1 pause
