@echo off
chcp 65001 >nul 2>&1
REM ====================================================
REM Hugo Teek Tools - 多工具版本检查和自动安装脚本 (Windows)
REM ====================================================
REM 检查并自动安装 hugo-teek-tools, hugo, pagefind
REM ====================================================

setlocal enabledelayedexpansion

REM 配置
set "VERSION_API_URL=https://download.xxdevops.cn/list"
set "VERSION_API_TIMEOUT=3"
set "BIN_DIR=bin\windows"

REM 定位到项目根目录
set SCRIPT_DIR=%~dp0
cd /d "%SCRIPT_DIR%..\..\"
set ROOT_DIR=%CD%

REM 统计
set /a INSTALLED_COUNT=0
set /a UPDATED_COUNT=0
set /a FAILED_COUNT=0

REM 跳转到主流程
goto :main

REM ====================================================
REM 函数: 获取远程数据
REM ====================================================
:get_remote_data
set "TEMP_JSON=%TEMP%\hugo-teek-tools-list-%RANDOM%.json"

REM 尝试使用 curl
where curl >nul 2>nul
if not errorlevel 1 (
    curl -s --connect-timeout %VERSION_API_TIMEOUT% --max-time %VERSION_API_TIMEOUT% "%VERSION_API_URL%" -o "%TEMP_JSON%" 2>nul
    if exist "%TEMP_JSON%" (
        for %%A in ("%TEMP_JSON%") do set "FILE_SIZE=%%~zA"
        if not "!FILE_SIZE!"=="0" (
            exit /b 0
        )
    )
)

REM 尝试使用 PowerShell
powershell -Command "try { $ProgressPreference = 'SilentlyContinue'; Invoke-WebRequest -Uri '%VERSION_API_URL%' -TimeoutSec %VERSION_API_TIMEOUT% -OutFile '%TEMP_JSON%' -UseBasicParsing } catch { exit 1 }" 2>nul
if exist "%TEMP_JSON%" (
    for %%A in ("%TEMP_JSON%") do set "FILE_SIZE=%%~zA"
    if not "!FILE_SIZE!"=="0" (
        exit /b 0
    )
)

REM 获取失败
if exist "%TEMP_JSON%" del "%TEMP_JSON%" 2>nul
exit /b 1

REM ====================================================
REM 函数: 从JSON提取值 (改进版)
REM ====================================================
:extract_json_value
set "json_file=%~1"
set "ps_expression=%~2"

REM 直接执行PowerShell表达式，避免引号转义问题
for /f "usebackq delims=" %%v in (`powershell -Command "$json = Get-Content '%json_file%' -Raw | ConvertFrom-Json; %ps_expression%" 2^>nul`) do (
    set "EXTRACT_RESULT=%%v"
)

REM 检查是否成功提取
if "!EXTRACT_RESULT!"=="" exit /b 1
exit /b 0

REM ====================================================
REM 函数: 获取本地工具版本
REM ====================================================
:get_local_version
set "tool_path=%~1"
set "version_cmd=%~2"
set "LOCAL_VERSION_RESULT="

if not exist "%tool_path%" (
    exit /b 1
)

for /f "tokens=*" %%v in ('"%tool_path%" %version_cmd% 2^>nul') do set "VERSION_OUTPUT=%%v"

if "!VERSION_OUTPUT!"=="" (
    exit /b 1
)

REM 提取版本号 (根据工具类型)
if "%version_cmd%"=="--version" (
    REM hugo-teek-tools: "hugo-teek-tools version 1.0.0"
    for /f "tokens=3" %%v in ("!VERSION_OUTPUT!") do set "LOCAL_VERSION_RESULT=%%v"
) else if "%version_cmd%"=="version" (
    REM hugo: "hugo v0.151.0..."
    for /f "tokens=1 delims=- " %%v in ("!VERSION_OUTPUT!") do (
        set "VER_STR=%%v"
        set "LOCAL_VERSION_RESULT=!VER_STR:v=!"
    )
) else (
    REM pagefind: "pagefind 1.4.0"
    for /f "tokens=2" %%v in ("!VERSION_OUTPUT!") do set "LOCAL_VERSION_RESULT=%%v"
)

if "!LOCAL_VERSION_RESULT!"=="" exit /b 1
exit /b 0

REM ====================================================
REM 函数: 验证PE文件
REM ====================================================
:verify_pe_file
set "file_path=%~1"

REM Windows PE文件必须以 "MZ" (0x4D5A) 开头
powershell -Command "$bytes = Get-Content '%file_path%' -Encoding Byte -TotalCount 2; if ($bytes[0] -eq 0x4D -and $bytes[1] -eq 0x5A) { exit 0 } else { exit 1 }" 2>nul
exit /b %errorlevel%

REM ====================================================
REM 函数: 下载文件
REM ====================================================
:download_file
set "url=%~1"
set "output_file=%~2"

echo 📥 下载中...
echo    URL: %url%

REM 尝试使用 curl
where curl >nul 2>nul
if not errorlevel 1 (
    curl -L -o "%output_file%" "%url%" 2>nul
    if exist "%output_file%" (
        for %%A in ("%output_file%") do set "FILE_SIZE=%%~zA"
        if not "!FILE_SIZE!"=="0" exit /b 0
    )
)

REM 尝试使用 PowerShell
powershell -Command "$ProgressPreference = 'SilentlyContinue'; Invoke-WebRequest -Uri '%url%' -OutFile '%output_file%' -UseBasicParsing" 2>nul
if exist "%output_file%" (
    for %%A in ("%output_file%") do set "FILE_SIZE=%%~zA"
    if not "!FILE_SIZE!"=="0" exit /b 0
)

REM 下载失败
if exist "%output_file%" del "%output_file%" 2>nul
exit /b 1

REM ====================================================
REM 函数: 安装工具
REM ====================================================
:install_tool
set "tool_name=%~1"
set "tool_path=%~2"
set "download_url=%~3"

set "temp_file=%TEMP%\%tool_name%.download.%RANDOM%.tmp"

call :download_file "%download_url%" "%temp_file%"
if errorlevel 1 (
    echo ❌ 下载失败
    echo.
    echo    可能原因:
    echo    1. 网络连接问题
    echo    2. URL无法访问
    echo.
    exit /b 1
)

REM 验证文件类型（Windows PE格式）
call :verify_pe_file "%temp_file%"
if errorlevel 1 (
    echo ❌ 下载的文件不是有效的Windows可执行文件
    echo.
    echo    可能原因:
    echo    1. 下载了错误平台的文件（Linux版本）
    echo    2. 文件损坏
    echo    3. JSON解析错误导致URL不正确
    echo.
    echo    实际下载的URL: %download_url%
    echo.
    del "%temp_file%" 2>nul
    exit /b 1
)

REM 检查文件大小（合理性检查）
for %%A in ("%temp_file%") do set "DL_FILE_SIZE=%%~zA"
if !DL_FILE_SIZE! LSS 102400 (
    echo ❌ 下载的文件太小 (!DL_FILE_SIZE! bytes)
    echo.
    echo    文件可能下载不完整或损坏
    echo.
    del "%temp_file%" 2>nul
    exit /b 1
)

REM 创建目录
if not exist "%BIN_DIR%" mkdir "%BIN_DIR%"

REM 移动文件
move /Y "%temp_file%" "%tool_path%" >nul 2>nul
if errorlevel 1 (
    echo ❌ 安装失败（无法移动文件）
    if exist "%temp_file%" del "%temp_file%" 2>nul
    exit /b 1
)

echo ✅ 下载完成
exit /b 0

REM ====================================================
REM 函数: 处理单个工具
REM ====================================================
:process_tool
set "tool_name=%~1"
set "tool_path=%~2"
set "ps_expr_url=%~3"
set "version_cmd=%~4"

REM 获取本地版本
call :get_local_version "%tool_path%" "%version_cmd%"
set "LOCAL_VER=!LOCAL_VERSION_RESULT!"

REM 获取远程版本
call :extract_json_value "%TEMP_JSON%" "$json.'hugo-teek-tools'.version"
set "REMOTE_VER=!EXTRACT_RESULT!"

REM 获取下载URL
call :extract_json_value "%TEMP_JSON%" "%ps_expr_url%"
set "DOWNLOAD_URL=!EXTRACT_RESULT!"

REM 检查是否成功获取远程信息
if "!REMOTE_VER!"=="" (
    echo ⚠️  无法获取 %tool_name% 的版本信息
    exit /b 1
)
if "!DOWNLOAD_URL!"=="" (
    echo ⚠️  无法获取 %tool_name% 的下载URL
    exit /b 1
)

REM 如果本地不存在，自动安装
if "!LOCAL_VER!"=="" (
    echo.
    echo ╔════════════════════════════════════════════════════════╗
    echo ║  📦 安装 %tool_name%                                  ║
    echo ╠════════════════════════════════════════════════════════╣
    echo ║  版本: !REMOTE_VER!                                   ║
    echo ╚════════════════════════════════════════════════════════╝
    echo.

    call :install_tool "%tool_name%" "%tool_path%" "!DOWNLOAD_URL!"
    if errorlevel 1 (
        echo.
        echo ❌ %tool_name% 安装失败
        echo.
        set /a FAILED_COUNT+=1
        exit /b 1
    )

    REM 验证安装
    call :get_local_version "%tool_path%" "%version_cmd%"
    set "INSTALLED_VER=!LOCAL_VERSION_RESULT!"

    if "!INSTALLED_VER!"=="" (
        echo ❌ %tool_name% 安装验证失败（无法运行）
        echo.
        set /a FAILED_COUNT+=1
        exit /b 1
    )

    echo ✅ %tool_name% 安装成功! (版本: !INSTALLED_VER!)
    echo.
    set /a INSTALLED_COUNT+=1
    exit /b 0
)

REM 本地已存在，检查是否需要更新（仅对 hugo-teek-tools）
if "%tool_name%"=="hugo-teek-tools" (
    if not "!LOCAL_VER!"=="!REMOTE_VER!" (
        echo.
        echo ╔════════════════════════════════════════════════════════╗
        echo ║  🎉 发现 %tool_name% 新版本!                        ║
        echo ╠════════════════════════════════════════════════════════╣
        echo ║  当前版本: !LOCAL_VER!                              ║
        echo ║  最新版本: !REMOTE_VER!                             ║
        echo ╚════════════════════════════════════════════════════════╝
        echo.

        set /p "RESPONSE=是否更新 %tool_name%? [Y/n]: "
        if "!RESPONSE!"=="" set "RESPONSE=Y"

        if /i "!RESPONSE!"=="Y" (
            REM 备份
            set "backup_file=%tool_path%.bak"
            copy /Y "%tool_path%" "!backup_file!" >nul 2>nul

            REM 下载并安装
            call :install_tool "%tool_name%" "%tool_path%" "!DOWNLOAD_URL!"
            if errorlevel 1 (
                echo ❌ %tool_name% 更新失败，恢复旧版本...
                if exist "!backup_file!" move /Y "!backup_file!" "%tool_path%" >nul 2>nul
                echo.
                set /a FAILED_COUNT+=1
                exit /b 1
            )

            REM 验证
            call :get_local_version "%tool_path%" "%version_cmd%"
            set "NEW_VER=!LOCAL_VERSION_RESULT!"

            if not "!NEW_VER!"=="!REMOTE_VER!" (
                echo ❌ %tool_name% 更新验证失败，恢复旧版本...
                if exist "!backup_file!" move /Y "!backup_file!" "%tool_path%" >nul 2>nul
                echo.
                set /a FAILED_COUNT+=1
                exit /b 1
            )

            echo ✅ %tool_name% 更新成功! (!LOCAL_VER! → !NEW_VER!)
            echo.
            if exist "!backup_file!" del "!backup_file!" 2>nul
            set /a UPDATED_COUNT+=1
        ) else (
            echo ⏭️  跳过更新 %tool_name%
            echo.
        )
    )
)

exit /b 0

REM ====================================================
REM 主流程
REM ====================================================
:main

REM 获取远程数据
call :get_remote_data
if errorlevel 1 (
    REM 网络不通或 API 错误
    REM 检查是否所有工具都已安装
    set ALL_INSTALLED=1

    if not exist "%BIN_DIR%\hugo-teek-tools.exe" (
        echo ❌ 错误: hugo-teek-tools 未安装，且无法连接到远程服务器
        set ALL_INSTALLED=0
    )
    if not exist "%BIN_DIR%\hugo.exe" (
        echo ❌ 错误: hugo 未安装，且无法连接到远程服务器
        set ALL_INSTALLED=0
    )
    if not exist "%BIN_DIR%\pagefind.exe" (
        echo ❌ 错误: pagefind 未安装，且无法连接到远程服务器
        set ALL_INSTALLED=0
    )

    if !ALL_INSTALLED!==0 (
        echo.
        echo 请检查网络连接或手动下载工具
        echo 按任意键退出...
        pause >nul
        exit /b 1
    )

    REM 所有工具都已安装，静默跳过
    goto :end
)

REM 处理每个工具（使用新的PowerShell表达式格式）
call :process_tool "hugo-teek-tools" "%BIN_DIR%\hugo-teek-tools.exe" "$json.'hugo-teek-tools'.win.'hugo-teek-tools.exe'" "--version"
call :process_tool "hugo" "%BIN_DIR%\hugo.exe" "$json.'hugo-teek-tools'.win.'hugo.exe'" "version"
call :process_tool "pagefind" "%BIN_DIR%\pagefind.exe" "$json.'hugo-teek-tools'.win.'pagefind.exe'" "--version"

REM 清理临时文件
if exist "%TEMP_JSON%" del "%TEMP_JSON%" 2>nul

REM 总结
if !INSTALLED_COUNT! GTR 0 (
    echo ════════════════════════════════════════
    echo 工具检查完成
    echo ════════════════════════════════════════
    if !INSTALLED_COUNT! GTR 0 echo   ✅ 新安装: !INSTALLED_COUNT! 个工具
    if !UPDATED_COUNT! GTR 0 echo   ✅ 已更新: !UPDATED_COUNT! 个工具
    if !FAILED_COUNT! GTR 0 echo   ❌ 失败: !FAILED_COUNT! 个工具
    echo.
)
if !UPDATED_COUNT! GTR 0 (
    if !INSTALLED_COUNT! EQU 0 (
        echo ════════════════════════════════════════
        echo 工具检查完成
        echo ════════════════════════════════════════
        if !UPDATED_COUNT! GTR 0 echo   ✅ 已更新: !UPDATED_COUNT! 个工具
        if !FAILED_COUNT! GTR 0 echo   ❌ 失败: !FAILED_COUNT! 个工具
        echo.
    )
)
if !FAILED_COUNT! GTR 0 (
    if !INSTALLED_COUNT! EQU 0 (
        if !UPDATED_COUNT! EQU 0 (
            echo ════════════════════════════════════════
            echo 工具检查完成
            echo ════════════════════════════════════════
            echo   ❌ 失败: !FAILED_COUNT! 个工具
            echo.
        )
    )
)

:end
endlocal
exit /b 0
