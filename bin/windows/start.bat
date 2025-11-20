@echo off
chcp 65001 >nul 2>&1
REM ====================================================
REM Hugo Teeker Theme - 开发模式启动脚本
REM ====================================================
REM
REM 功能：
REM - 检查并下载缺失的工具
REM - 执行所有构建工具
REM - 生成搜索索引
REM - 启动 Hugo 开发服务器
REM

setlocal

REM 定位到项目根目录（从 bin/windows 向上两级）
set SCRIPT_DIR=%~dp0
cd /d "%SCRIPT_DIR%..\..\"
set ROOT_DIR=%CD%

echo ====================================================
echo Hugo Teeker Theme - 开发模式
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

REM 3. 快速构建站点（用于生成搜索索引）
echo ====================================================
echo 构建站点...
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

REM 4.5 启动内容监听器（后台）
echo ====================================================
echo 启动内容监听器...
echo ====================================================
echo.
echo 监听配置: 读取 hugo.toml 中的 params.development.watchDir
echo 日志文件: .content-watcher.log
start /B "" bin\windows\content-watcher.exe "%ROOT_DIR%" >nul 2>&1
echo [已启动] 内容监听器在后台运行，文件变化将自动触发 VitePress 语法转换
echo.

REM 5. 启动 Hugo 开发服务器
echo ====================================================
echo 启动 Hugo 开发服务器...
echo ====================================================
echo.
echo 访问地址: http://localhost:8080
echo 按 Ctrl+C 停止服务器
echo 监听目录: 根据 hugo.toml 的 params.development.watchDir 配置
echo.
bin\windows\hugo.exe server --source=hugo-teek-site --contentDir=.content-vp-converted --bind=0.0.0.0 --port=8080 --buildDrafts
