@echo off
rem Double-click to open the app. ASCII only: cmd.exe can misread Korean in this file.
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul || (
  type scripts\need-node.txt
  if not defined CI pause
  exit /b 1
)
node scripts/start.mjs %* || (
  if not defined CI pause
  exit /b 1
)
if not defined CI pause
