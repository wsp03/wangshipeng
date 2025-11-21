@echo off
chcp 65001 >nul 2>&1
REM ====================================================
REM Hugo Teek 文档库 - 开发模式
REM ====================================================

setlocal

REM 定位到项目根目录
set SCRIPT_DIR=%~dp0
cd /d "%SCRIPT_DIR%..\..\"
set ROOT_DIR=%CD%

echo ====================================================
echo Hugo Teek 文档库 - 开发模式
echo ====================================================
echo.

REM 检查并自动安装工具
call "%SCRIPT_DIR%check-and-install.bat"
if errorlevel 1 (
    echo.
    echo [错误] 工具检查失败，无法继续
    pause
    exit /b 1
)

REM 检查并初始化配置文件
if not exist "tools\config.yaml" (
    echo.
    echo ====================================================
    echo 初始化配置文件
    echo ====================================================
    echo.
    echo 配置文件不存在，正在创建默认配置...
    bin\windows\hugo-teek-tools.exe init
    if errorlevel 1 (
        echo [错误] 配置文件初始化失败
        pause
        exit /b 1
    )
    echo 配置文件已创建: tools\config.yaml
    echo.
)

echo ====================================================
echo 清理旧文件
echo ====================================================
echo.

bin\windows\hugo-teek-tools.exe clean

echo.
echo ====================================================
echo 执行数据生成
echo ====================================================
echo.

REM 修复 Front Matter
echo [1/6] 修复 Front Matter...
bin\windows\hugo-teek-tools.exe frontmatter

REM 生成 Permalink
echo [2/6] 生成 Permalink...
bin\windows\hugo-teek-tools.exe permalink

REM 生成侧边栏排序
echo [3/6] 生成侧边栏排序...
bin\windows\hugo-teek-tools.exe sidebar

REM 生成索引页
echo [4/6] 生成索引页...
bin\windows\hugo-teek-tools.exe index

REM VitePress 语法转换
echo [5/6] VitePress 语法转换...
bin\windows\hugo-teek-tools.exe convert

REM 文档分析
echo [6/6] 文档分析...
bin\windows\hugo-teek-tools.exe analysis

echo.
echo ====================================================
echo 启动开发服务器
echo ====================================================
echo.
echo 访问地址: http://localhost:8080
echo 按 Ctrl+C 停止服务器
echo.

bin\windows\hugo.exe server --source=hugo-teek-site --contentDir=.content-vp-converted --bind=0.0.0.0 --port=8080 --buildDrafts

endlocal
