@echo off
chcp 65001 >nul 2>&1
REM ====================================================
REM Hugo Teek 文档库构建工具 (使用新的统一工具)
REM ====================================================

setlocal

REM 定位到项目根目录
set SCRIPT_DIR=%~dp0
cd /d "%SCRIPT_DIR%..\..\"
set ROOT_DIR=%CD%

echo ====================================================
echo Hugo Teek 文档库 - 生产构建 (新工具)
echo ====================================================
echo.

REM 检查 hugo-teek-tools.exe 是否存在
if not exist "bin\windows\hugo-teek-tools.exe" (
    echo [错误] hugo-teek-tools.exe 未找到
    echo.
    echo 请先运行以下命令编译工具:
    echo   cd tools
    echo   make install-windows
    echo.
    pause
    exit /b 1
)

REM 检查 hugo.exe 是否存在
if not exist "bin\windows\hugo.exe" (
    echo [错误] hugo.exe 未找到
    echo 请下载 Hugo Extended 并放置到 bin\windows\ 目录
    echo.
    pause
    exit /b 1
)

REM 检查 pagefind.exe 是否存在
if not exist "bin\windows\pagefind.exe" (
    echo [错误] pagefind.exe 未找到
    echo 请下载 Pagefind 并放置到 bin\windows\ 目录
    echo.
    pause
    exit /b 1
)

echo ====================================================
echo 执行构建流程（使用 hugo-teek-tools）
echo ====================================================
echo.

REM 执行完整构建流程
bin\windows\hugo-teek-tools.exe build
if errorlevel 1 (
    echo.
    echo [错误] 构建流程执行失败
    pause
    exit /b 1
)

echo.
echo ====================================================
echo 构建站点
echo ====================================================
echo.

bin\windows\hugo.exe --source=hugo-teek-site --contentDir=.content-vp-converted --minify
if errorlevel 1 (
    echo [错误] 站点构建失败
    pause
    exit /b 1
)

echo.
echo ====================================================
echo 生成搜索索引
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
