@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 描描寫字本：http://localhost:5180/
start "" http://localhost:5180/
node server.js 5180
pause
