@echo off
REM ====================================================
REM Hugo Teek Tools 快速调用脚本
REM 用法: hugo-teek.bat <command> [args]
REM ====================================================

setlocal

REM 定位到项目根目录
set SCRIPT_DIR=%~dp0
cd /d "%SCRIPT_DIR%..\..\"

REM 检查工具是否存在
if not exist "bin\windows\hugo-teek-tools.exe" (
    echo [错误] hugo-teek-tools.exe 未找到
    echo.
    echo 请先运行以下命令编译工具:
    echo   cd tools
    echo   make install-windows
    echo.
    exit /b 1
)

REM 执行命令
bin\windows\hugo-teek-tools.exe %*

endlocal
