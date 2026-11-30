@echo off
chcp 65001 >nul
title PRISM 14 : 운명의 공명 (PC Launcher)
cd /d "%~dp0"
echo ====================================================
echo   PRISM 14 : 운명의 공명 (Neon Oracle Roguelike)
echo   PC 독립 실행 창을 여는 중입니다...
echo   (게임 창을 닫으면 자동으로 종료됩니다)
echo ====================================================
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1"
