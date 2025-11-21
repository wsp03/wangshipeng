@echo off
chcp 65001 >nul 2>&1
REM ====================================================
REM Hugo Teek 文档库 - 开发模式 (使用新的统一工具)
REM ====================================================

setlocal

REM 定位到项目根目录
set SCRIPT_DIR=%~dp0
cd /d "%SCRIPT_DIR%..\..\"
set ROOT_DIR=%CD%

echo ====================================================
echo Hugo Teek 文档库 - 开发模式 (新工具)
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

REM 检查并更新工具版本
if exist "bin\windows\check-version.bat" (
    call "bin\windows\check-version.bat"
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
