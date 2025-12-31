@echo off
REM ====================================================
REM Hugo Teek Tools - 自动下载必需工具 (Windows)
REM ====================================================
REM 下载 Hugo Extended 和 hugo-teek-tools 到 bin\windows\
REM ====================================================

REM 设置控制台编码为 UTF-8，解决中文乱码问题
chcp 65001 >nul 2>&1

setlocal enabledelayedexpansion

REM ====================================================
REM 配置区域 - 根据需要修改以下配置
REM ====================================================

REM 工具版本
if not defined HUGO_VERSION set HUGO_VERSION=0.151.0

REM 下载源配置
REM DOWNLOAD_SOURCE: 下载源选择
REM   - github: 从 GitHub 官方下载（默认）
REM   - custom: 从自定义 CDN 下载
if not defined DOWNLOAD_SOURCE set DOWNLOAD_SOURCE=github

REM 自定义 CDN 下载地址（DOWNLOAD_SOURCE=custom 时生效）
if not defined CUSTOM_CDN_BASE set CUSTOM_CDN_BASE=https://cnb.cool/yuwen-gueen/hugo-teek-binary/-/git/raw/dist/dist
if not defined HUGO_DOWNLOAD_URL set HUGO_DOWNLOAD_URL=%CUSTOM_CDN_BASE%/hugo-teek-tools/win/hugo.exe?download=true
if not defined HUGO_TEEK_TOOLS_DOWNLOAD_URL set HUGO_TEEK_TOOLS_DOWNLOAD_URL=%CUSTOM_CDN_BASE%/hugo-teek-tools/win/hugo-teek-tools.exe?download=true

REM ====================================================
REM 以下为脚本内部逻辑，一般无需修改
REM ====================================================

REM 获取脚本所在目录（bin\windows）
set "BIN_DIR=%~dp0"
set "BIN_DIR=%BIN_DIR:~0,-1%"

REM 创建目录（如果不存在）
if not exist "%BIN_DIR%" mkdir "%BIN_DIR%"

echo =====================================================
echo Hugo Teek Tools - 下载必需工具 (Windows)
echo =====================================================
echo 下载源: %DOWNLOAD_SOURCE%
echo.

REM ====================================================
REM 下载 Hugo Extended
REM ====================================================

set "HUGO_BIN=%BIN_DIR%\hugo.exe"

if exist "%HUGO_BIN%" (
    echo [32m✓ Hugo 已存在[0m
    for /f "tokens=*" %%i in ('"%HUGO_BIN%" version 2^>nul') do set EXISTING_VERSION=%%i
    echo    当前版本: !EXISTING_VERSION!

    if "%DOWNLOAD_SOURCE%"=="github" (
        echo    期望版本: v%HUGO_VERSION%
        REM 这里可以添加版本检查逻辑
    )
    echo.
) else (
    echo [34m下载 Hugo Extended...[0m

    if "%DOWNLOAD_SOURCE%"=="custom" (
        set "HUGO_URL=%HUGO_DOWNLOAD_URL%"
        echo    来源: 自定义 CDN
    ) else (
        set "HUGO_URL=https://github.com/gohugoio/hugo/releases/download/v%HUGO_VERSION%/hugo_extended_%HUGO_VERSION%_windows-amd64.zip"
        echo    版本: v%HUGO_VERSION%
    )

    echo    URL: !HUGO_URL!

    if "%DOWNLOAD_SOURCE%"=="custom" (
        REM 自定义 CDN：直接下载二进制
        echo.
        echo    开始下载 Hugo...
        echo    ┌────────────────────────────────────────────────────────┐
        echo    │ URL: !HUGO_URL!
        echo    └────────────────────────────────────────────────────────┘
        echo.
        curl -L --progress-bar -o "%HUGO_BIN%" "!HUGO_URL!" || (
            echo [31m✗ 下载失败[0m
            exit /b 1
        )
    ) else (
        REM GitHub：下载压缩包并解压
        set "HUGO_TMP=%TEMP%\hugo_%HUGO_VERSION%.zip"
        echo.
        echo    开始下载 Hugo 压缩包...
        echo    ┌────────────────────────────────────────────────────────┐
        echo    │ URL: !HUGO_URL!
        echo    └────────────────────────────────────────────────────────┘
        echo.
        curl -L --progress-bar -o "!HUGO_TMP!" "!HUGO_URL!" || (
            echo [31m✗ 下载失败[0m
            exit /b 1
        )

        echo    正在解压...
        powershell -command "Expand-Archive -Path '!HUGO_TMP!' -DestinationPath '%TEMP%\hugo_extract' -Force"
        move /y "%TEMP%\hugo_extract\hugo.exe" "%HUGO_BIN%" >nul
        del "!HUGO_TMP!"
        rmdir /s /q "%TEMP%\hugo_extract"
    )

    echo.
    echo [32m✓ Hugo Extended 下载完成[0m

    REM 显示版本和文件大小
    for /f "tokens=*" %%i in ('"%HUGO_BIN%" version 2^>nul') do set INSTALLED_VERSION=%%i
    echo    版本: !INSTALLED_VERSION!

    for %%A in ("%HUGO_BIN%") do (
        set /a "SIZE_MB=%%~zA / 1048576"
        echo    大小: !SIZE_MB! MB
    )
    echo    位置: %HUGO_BIN%
    echo.
)

REM ====================================================
REM 下载 hugo-teek-tools（仅在 custom 模式下）
REM ====================================================

set "TOOLS_BIN=%BIN_DIR%\hugo-teek-tools.exe"

if "%DOWNLOAD_SOURCE%"=="custom" (
    if exist "%TOOLS_BIN%" (
        echo [32m✓ hugo-teek-tools 已存在[0m
        echo    位置: %TOOLS_BIN%
        echo.
    ) else (
        echo [34m下载 hugo-teek-tools...[0m
        echo    来源: 自定义 CDN
        echo.
        echo    开始下载 hugo-teek-tools...
        echo    ┌────────────────────────────────────────────────────────┐
        echo    │ URL: %HUGO_TEEK_TOOLS_DOWNLOAD_URL%
        echo    └────────────────────────────────────────────────────────┘
        echo.
        curl -L --progress-bar -o "%TOOLS_BIN%" "%HUGO_TEEK_TOOLS_DOWNLOAD_URL%" || (
            echo [31m✗ 下载失败[0m
            exit /b 1
        )
        echo.
        echo [32m✓ hugo-teek-tools 下载完成[0m

        REM 显示文件大小
        for %%A in ("%TOOLS_BIN%") do (
            set /a "SIZE_MB=%%~zA / 1048576"
            echo    大小: !SIZE_MB! MB
        )
        echo    位置: %TOOLS_BIN%
        echo.
    )
) else (
    echo [33m! hugo-teek-tools 需要本地编译[0m
    echo    运行: make install-tools
    echo.
)

REM ====================================================
REM 总结
REM ====================================================

echo =====================================================
echo [32m✓ 工具准备完成！[0m
echo =====================================================
echo.
echo 下载源: %DOWNLOAD_SOURCE%
echo.
echo 已安装工具:
if exist "%HUGO_BIN%" (
    for /f "tokens=*" %%i in ('"%HUGO_BIN%" version 2^>nul') do echo   • Hugo: %%i
)
if exist "%TOOLS_BIN%" (
    echo   • hugo-teek-tools: 已安装
)
echo.
echo 工具位置:
if exist "%HUGO_BIN%" echo   • %HUGO_BIN%
if exist "%TOOLS_BIN%" echo   • %TOOLS_BIN%
echo.

REM 使用说明
echo =====================================================
echo 使用说明:
echo =====================================================
echo.
echo 1. 使用默认 GitHub 源（默认）:
echo    bin\windows\download-tools.bat
echo.
echo 2. 使用自定义 CDN 源:
echo    set DOWNLOAD_SOURCE=custom
echo    bin\windows\download-tools.bat
echo.
echo 3. 自定义下载地址:
echo    set HUGO_DOWNLOAD_URL=https://your-cdn.com/hugo.exe
echo    set HUGO_TEEK_TOOLS_DOWNLOAD_URL=https://your-cdn.com/hugo-teek-tools.exe
echo    set DOWNLOAD_SOURCE=custom
echo    bin\windows\download-tools.bat
echo.

endlocal
