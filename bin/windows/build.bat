@echo off
chcp 65001 >nul 2>&1
REM ====================================================
REM Hugo Teeker Theme - 生产构建脚本
REM ====================================================
REM
REM 功能：
REM - 检查并下载缺失的工具
REM - 执行所有构建工具
REM - 构建生产版本（压缩优化）
REM - 生成搜索索引
REM

setlocal

REM 定位到项目根目录（从 bin/windows 向上两级）
set SCRIPT_DIR=%~dp0
cd /d "%SCRIPT_DIR%..\..\"
set ROOT_DIR=%CD%

echo ====================================================
echo Hugo Teeker Theme - 生产构建
echo ====================================================
echo.

REM 1. 检查和下载工具
call bin\windows\tools\setup-tools.bat
if errorlevel 1 (
    echo.
    echo [错误] 工具准备失败
    pause
    exit /b 1
)

echo.

REM 2. 执行构建工具
call bin\windows\tools\run-tools.bat
if errorlevel 1 (
    echo.
    echo [错误] 构建工具执行失败
    pause
    exit /b 1
)

REM 3. 构建生产版本
echo ====================================================
echo 构建生产版本...
echo ====================================================
echo.
bin\windows\hugo.exe --source=hugo-teek-site --contentDir=.content-vp-converted --minify
if errorlevel 1 (
    echo [错误] 站点构建失败
    pause
    exit /b 1
)
echo.

REM 4. 生成搜索索引
echo ====================================================
echo 生成搜索索引...
echo ====================================================
echo.
bin\windows\pagefind.exe --site hugo-teek-site\public --output-subdir _pagefind
if errorlevel 1 (
    echo [错误] 搜索索引生成失败
    pause
    exit /b 1
)
echo.

echo ====================================================
echo 构建完成！
echo ====================================================
echo.
echo 输出目录: hugo-teek-site\public
echo.
pause
