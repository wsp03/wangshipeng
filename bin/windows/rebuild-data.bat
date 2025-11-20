@echo off
chcp 65001 >nul 2>&1
REM ====================================================
REM Hugo Teeker Theme - 重新生成数据脚本
REM ====================================================
REM
REM 功能：在开发服务器运行时重新生成数据和索引
REM 使用场景：修改了 Front Matter 字段，需要更新数据
REM

setlocal

REM 定位到项目根目录
set SCRIPT_DIR=%~dp0
cd /d "%SCRIPT_DIR%..\..\"
set ROOT_DIR=%CD%

echo ====================================================
echo 重新生成数据和索引...
echo ====================================================
echo.

REM 执行构建工具
call bin\windows\tools\run-tools.bat
if errorlevel 1 (
    echo.
    echo [错误] 数据生成失败
    pause
    exit /b 1
)

echo.
echo ====================================================
echo 完成！
echo ====================================================
echo.
echo Hugo 将自动检测变化并重新加载页面
echo.
pause
