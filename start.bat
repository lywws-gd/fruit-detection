@echo off
chcp 65001 >nul
title 果园成熟度检测系统

echo ========================================
echo   果园成熟度检测系统 v1.0
echo   正在启动服务...
echo ========================================

cd /d "%~dp0"

pip install -r requirements.txt -q

echo.
start http://127.0.0.1:5000

python app.py
pause
