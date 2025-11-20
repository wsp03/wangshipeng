@echo off
chcp 65001 >nul 2>&1
REM ====================================================
REM Hugo Teeker Theme - 强制更新构建工具
REM ====================================================
REM
REM 功能：
REM - 从远程 Git 仓库拉取最新的构建工具
REM - 自动替换本地的 exe 文件
REM - 不更新 hugo.exe 和 pagefind.exe
REM

setlocal enabledelayedexpansion

REM 获取脚本所在目录（bin/windows）
set SCRIPT_DIR=%~dp0
set DEST_DIR=%SCRIPT_DIR%

echo ====================================================
echo Hugo Teeker Theme - 工具更新程序
echo ====================================================
echo.
echo 说明: 此脚本仅更新构建工具
echo       不会更新 hugo.exe 和 pagefind.exe
echo.

REM 调用 Git 下载脚本（仅更新构建工具）
call "%SCRIPT_DIR%tools\download-tools-from-git.bat" buildtools

if errorlevel 1 (
    echo.
    echo [失败] 工具更新失败
    echo.
    pause
    exit /b 1
)

echo.
echo ====================================================
echo 更新完成！
echo ====================================================
echo.

REM 动态显示已更新的构建工具
echo 已更新的构建工具:
for %%F in ("%DEST_DIR%\*.exe") do (
    set TOOL_NAME=%%~nxF
    if not "!TOOL_NAME!"=="hugo.exe" (
        if not "!TOOL_NAME!"=="pagefind.exe" (
            echo   [√] !TOOL_NAME!
        )
    )
)

echo.
echo 保持不变的基础工具:
if exist "%DEST_DIR%\hugo.exe" echo   [√] hugo.exe (已保留)
if exist "%DEST_DIR%\pagefind.exe" echo   [√] pagefind.exe (已保留)
echo.
pause
