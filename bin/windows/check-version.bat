@echo off
chcp 65001 >nul 2>&1
REM ====================================================
REM Hugo Teek Tools - 版本检查和自动更新脚本 (Windows)
REM ====================================================
REM 检查远程版本,提示用户确认后自动更新 hugo-teek-tools
REM ====================================================

setlocal enabledelayedexpansion

REM 配置
set "VERSION_API_URL=https://download.xxdevops.cn/list"
set "VERSION_API_TIMEOUT=3"
set "TOOL_BIN=bin\windows\hugo-teek-tools.exe"
set "BACKUP_SUFFIX=.bak.exe"

REM 定位到项目根目录
set SCRIPT_DIR=%~dp0
cd /d "%SCRIPT_DIR%..\..\"
set ROOT_DIR=%CD%

REM ====================================================
REM 函数: 静默退出 (网络或API错误时)
REM ====================================================
:silent_exit
exit /b 0

REM ====================================================
REM 主流程
REM ====================================================

REM 检查工具是否存在并获取本地版本
set "LOCAL_VERSION="
if exist "%TOOL_BIN%" (
    for /f "tokens=*" %%v in ('"%TOOL_BIN%" --version 2^>nul') do set "VERSION_OUTPUT=%%v"
    if not "!VERSION_OUTPUT!"=="" (
        for /f "tokens=3" %%v in ("!VERSION_OUTPUT!") do set "LOCAL_VERSION=%%v"
    )
)

REM 请求远程 API (使用 curl)
where curl >nul 2>nul
if errorlevel 1 (
    REM curl 不可用,尝试使用 PowerShell
    goto :use_powershell
)

:use_curl
REM 使用 curl 请求 API
set "TEMP_JSON=%TEMP%\hugo-teek-version-%RANDOM%.json"
curl -s --connect-timeout %VERSION_API_TIMEOUT% --max-time %VERSION_API_TIMEOUT% "%VERSION_API_URL%" -o "%TEMP_JSON%" 2>nul

if not exist "%TEMP_JSON%" (
    goto :check_network_error
)

REM 检查文件是否为空
for %%A in ("%TEMP_JSON%") do set "FILE_SIZE=%%~zA"
if "%FILE_SIZE%"=="0" (
    del "%TEMP_JSON%" 2>nul
    goto :check_network_error
)

goto :parse_json

:use_powershell
REM 使用 PowerShell 请求 API
set "TEMP_JSON=%TEMP%\hugo-teek-version-%RANDOM%.json"
powershell -Command "try { $ProgressPreference = 'SilentlyContinue'; Invoke-WebRequest -Uri '%VERSION_API_URL%' -TimeoutSec %VERSION_API_TIMEOUT% -OutFile '%TEMP_JSON%' -UseBasicParsing } catch { exit 1 }" 2>nul

if not exist "%TEMP_JSON%" (
    goto :check_network_error
)

REM 检查文件是否为空
for %%A in ("%TEMP_JSON%") do set "FILE_SIZE=%%~zA"
if "%FILE_SIZE%"=="0" (
    del "%TEMP_JSON%" 2>nul
    goto :check_network_error
)

:parse_json
REM 解析 JSON (使用 PowerShell)
for /f "usebackq delims=" %%v in (`powershell -Command "$json = Get-Content '%TEMP_JSON%' -Raw | ConvertFrom-Json; $json.'hugo-teek-tools'.version" 2^>nul`) do set "REMOTE_VERSION=%%v"
for /f "usebackq delims=" %%u in (`powershell -Command "$json = Get-Content '%TEMP_JSON%' -Raw | ConvertFrom-Json; $json.'hugo-teek-tools'.win.'hugo-teek-tools.exe'" 2^>nul`) do set "DOWNLOAD_URL=%%u"

REM 清理临时文件
del "%TEMP_JSON%" 2>nul

REM 检查是否成功解析
if "%REMOTE_VERSION%"=="" (
    goto :silent_exit
)
if "%DOWNLOAD_URL%"=="" (
    goto :silent_exit
)

REM 比较版本
if "%LOCAL_VERSION%"=="%REMOTE_VERSION%" (
    REM 版本相同,静默跳过
    goto :silent_exit
)

REM 发现新版本
echo.
echo ╔════════════════════════════════════════════════════════╗
echo ║  🎉 发现 hugo-teek-tools 新版本!                      ║
echo ╠════════════════════════════════════════════════════════╣
echo ║  当前版本: %LOCAL_VERSION%                                    ║
echo ║  最新版本: %REMOTE_VERSION%                                   ║
echo ╚════════════════════════════════════════════════════════╝
echo.

REM 询问用户是否更新
set /p "RESPONSE=是否立即更新? [Y/n]: "

REM 默认为 Yes
if "%RESPONSE%"=="" set "RESPONSE=Y"

REM 检查用户输入
if /i not "%RESPONSE%"=="Y" (
    if /i not "%RESPONSE%"=="y" (
        echo ⏭️  跳过更新
        echo.
        exit /b 0
    )
)

echo.
echo ════════════════════════════════════════
echo 开始更新 hugo-teek-tools
echo ════════════════════════════════════════
echo.

REM 下载新版本
set "TEMP_FILE=%TEMP%\hugo-teek-tools-new-%RANDOM%.exe"

echo 📥 下载新版本...
echo    URL: %DOWNLOAD_URL%

where curl >nul 2>nul
if errorlevel 1 (
    REM 使用 PowerShell 下载
    powershell -Command "$ProgressPreference = 'SilentlyContinue'; Invoke-WebRequest -Uri '%DOWNLOAD_URL%' -OutFile '%TEMP_FILE%' -UseBasicParsing" 2>nul
) else (
    REM 使用 curl 下载
    curl -L -o "%TEMP_FILE%" "%DOWNLOAD_URL%" 2>nul
)

if not exist "%TEMP_FILE%" (
    echo ❌ 下载失败
    echo.
    exit /b 1
)

REM 检查文件是否非空
for %%A in ("%TEMP_FILE%") do set "DOWNLOAD_SIZE=%%~zA"
if "%DOWNLOAD_SIZE%"=="0" (
    echo ❌ 下载的文件为空
    del "%TEMP_FILE%" 2>nul
    echo.
    exit /b 1
)

REM 安装新版本
echo 🔧 安装新版本...

REM 备份旧版本
set "BACKUP_FILE=%TOOL_BIN%%BACKUP_SUFFIX%"
if exist "%TOOL_BIN%" (
    echo    备份旧版本到: %BACKUP_FILE%
    copy /Y "%TOOL_BIN%" "%BACKUP_FILE%" >nul 2>nul
    if errorlevel 1 (
        echo ❌ 备份失败
        del "%TEMP_FILE%" 2>nul
        echo.
        exit /b 1
    )
)

REM 替换新版本
echo    替换二进制文件...
move /Y "%TEMP_FILE%" "%TOOL_BIN%" >nul 2>nul
if errorlevel 1 (
    echo ❌ 替换失败
    REM 恢复备份
    if exist "%BACKUP_FILE%" (
        move /Y "%BACKUP_FILE%" "%TOOL_BIN%" >nul 2>nul
    )
    del "%TEMP_FILE%" 2>nul
    echo.
    exit /b 1
)

REM 验证新版本
echo ✅ 验证新版本...

for /f "tokens=*" %%v in ('"%TOOL_BIN%" --version 2^>nul') do set "NEW_VERSION_OUTPUT=%%v"
for /f "tokens=3" %%v in ("%NEW_VERSION_OUTPUT%") do set "INSTALLED_VERSION=%%v"

if "%INSTALLED_VERSION%"=="" (
    echo ❌ 无法获取新版本号
    REM 恢复备份
    if exist "%BACKUP_FILE%" (
        move /Y "%BACKUP_FILE%" "%TOOL_BIN%" >nul 2>nul
        echo ✅ 已恢复旧版本
    )
    echo.
    exit /b 1
)

if not "%INSTALLED_VERSION%"=="%REMOTE_VERSION%" (
    echo ⚠️  版本不匹配: 期望 %REMOTE_VERSION%, 实际 %INSTALLED_VERSION%
    REM 恢复备份
    if exist "%BACKUP_FILE%" (
        move /Y "%BACKUP_FILE%" "%TOOL_BIN%" >nul 2>nul
        echo ✅ 已恢复旧版本
    )
    echo.
    exit /b 1
)

echo    版本: %INSTALLED_VERSION%

REM 清理备份文件
del "%BACKUP_FILE%" 2>nul

REM 成功
echo.
echo ════════════════════════════════════════
echo ✅ 更新成功!
echo ════════════════════════════════════════
echo    %LOCAL_VERSION% → %REMOTE_VERSION%
echo.

endlocal
exit /b 0
