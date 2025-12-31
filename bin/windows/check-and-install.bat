@echo off
REM ====================================================
REM Hugo Teek Tools - Auto Download with Version Check
REM ====================================================

REM 设置控制台编码为 UTF-8，解决中文乱码问题
chcp 65001 >nul 2>&1

setlocal enabledelayedexpansion

set "BASE_URL=https://cnb.cool/yuwen-gueen/hugo-teek-binary/-/git/raw/dist/dist/hugo-teek-tools/win"
set "VERSION_URL=https://download.xxdevops.cn/dist/blog-map.json"
set "BIN_DIR=bin\windows"
set "FORCE_UPDATE="

REM Check for --force flag
if "%~1"=="--force" set "FORCE_UPDATE=1"

REM Navigate to project root
set SCRIPT_DIR=%~dp0
cd /d "%SCRIPT_DIR%..\..\"

REM Create bin directory if not exists
if not exist "%BIN_DIR%" mkdir "%BIN_DIR%"

echo ====================================================
echo Hugo Teek Tools - Checking for Updates
echo ====================================================
echo.

REM ====================================================
REM Fetch remote version from blog-map.json
REM ====================================================

set "TEMP_JSON=%TEMP%\blog-map-%RANDOM%.json"
set "REMOTE_VERSION="

echo [*] Fetching version info from server...
curl -sL -o "%TEMP_JSON%" "%VERSION_URL%" 2>nul
if exist "%TEMP_JSON%" (
    REM Extract version string from JSON
    REM Format: "version": "hugo-teek-tools version 3.0 (commit: ...)"
    for /f "tokens=*" %%a in ('findstr /C:"\"version\"" "%TEMP_JSON%"') do (
        set "VERSION_LINE=%%a"
    )

    REM Remove everything before the colon
    for /f "tokens=2 delims=:" %%a in ("!VERSION_LINE!") do (
        set "VERSION_STRING=%%a"
    )

    REM Remove quotes and commas
    set "VERSION_STRING=!VERSION_STRING:"=!"
    set "VERSION_STRING=!VERSION_STRING:,=!"

    REM Extract version number (3rd token: hugo-teek-tools version 3.0)
    for /f "tokens=3" %%b in ("!VERSION_STRING!") do (
        set "REMOTE_VERSION=%%b"
    )

    del "%TEMP_JSON%" 2>nul
)

if defined REMOTE_VERSION (
    echo [OK] Remote version: %REMOTE_VERSION%
) else (
    echo [WARN] Could not fetch remote version, will check file existence only
)

echo.

REM ====================================================
REM Check and update hugo-teek-tools.exe
REM ====================================================

set "TOOL_PATH=%BIN_DIR%\hugo-teek-tools.exe"
set "NEED_DOWNLOAD="

if exist "%TOOL_PATH%" (
    if defined FORCE_UPDATE (
        echo [*] Force update enabled, will re-download hugo-teek-tools.exe
        set "NEED_DOWNLOAD=1"
        del "%TOOL_PATH%" 2>nul
    ) else if defined REMOTE_VERSION (
        REM Get local version
        REM Format: hugo-teek-tools version 2.0 (commit: ...)
        set "LOCAL_VERSION="
        for /f "tokens=3" %%v in ('"%TOOL_PATH%" --version 2^>^&1') do (
            if not defined LOCAL_VERSION set "LOCAL_VERSION=%%v"
        )

        if defined LOCAL_VERSION (
            echo [*] Local version: !LOCAL_VERSION!
            echo [*] Remote version: %REMOTE_VERSION%

            REM Compare versions (simple string comparison)
            if "!LOCAL_VERSION!" NEQ "%REMOTE_VERSION%" (
                echo.
                echo ====================================================
                echo 🎉 NEW VERSION AVAILABLE!
                echo ====================================================
                echo Current version: !LOCAL_VERSION!
                echo Latest version:  %REMOTE_VERSION%
                echo.
                echo Auto-updating hugo-teek-tools.exe...
                echo ====================================================
                echo.
                set "NEED_DOWNLOAD=1"
                del "%TOOL_PATH%" 2>nul
            ) else (
                echo [OK] hugo-teek-tools.exe is up to date
            )
        ) else (
            echo [WARN] Could not get local version, keeping existing file
        )
    ) else (
        echo [OK] hugo-teek-tools.exe exists
    )
) else (
    echo [*] hugo-teek-tools.exe not found
    set "NEED_DOWNLOAD=1"
)

if defined NEED_DOWNLOAD (
    echo [*] Downloading hugo-teek-tools.exe...
    echo.
    echo    +----------------------------------------------------------+
    echo    ^| URL: %BASE_URL%/hugo-teek-tools.exe?download=true
    echo    +----------------------------------------------------------+
    echo.
    curl -L --progress-bar -o "%TOOL_PATH%" "%BASE_URL%/hugo-teek-tools.exe?download=true" 2>nul
    if exist "%TOOL_PATH%" (
        for %%A in ("%TOOL_PATH%") do (
            if %%~zA GTR 10240 (
                echo.
                echo ====================================================
                echo ✅ UPDATE SUCCESSFUL
                echo ====================================================
                echo hugo-teek-tools.exe updated to version %REMOTE_VERSION%

                REM 显示文件大小
                set /a "SIZE_MB=%%~zA / 1048576"
                echo File size: !SIZE_MB! MB
                echo ====================================================
                echo.
            ) else (
                echo [ERROR] Download failed or file too small
                del "%TOOL_PATH%" 2>nul
                exit /b 1
            )
        )
    ) else (
        echo [ERROR] Download failed
        exit /b 1
    )
)

echo.

REM ====================================================
REM Check and download hugo.exe
REM ====================================================

set "HUGO_PATH=%BIN_DIR%\hugo.exe"

if not exist "%HUGO_PATH%" (
    echo [*] Downloading hugo.exe...
    echo.
    echo    +----------------------------------------------------------+
    echo    ^| URL: %BASE_URL%/hugo.exe?download=true
    echo    +----------------------------------------------------------+
    echo.
    curl -L --progress-bar -o "%HUGO_PATH%" "%BASE_URL%/hugo.exe?download=true" 2>nul
    if exist "%HUGO_PATH%" (
        for %%A in ("%HUGO_PATH%") do (
            if %%~zA GTR 1048576 (
                echo.
                echo [OK] hugo.exe downloaded

                REM 显示文件大小
                set /a "SIZE_MB=%%~zA / 1048576"
                echo      File size: !SIZE_MB! MB
            ) else (
                echo [ERROR] Download failed or file too small
                del "%HUGO_PATH%" 2>nul
                exit /b 1
            )
        )
    ) else (
        echo [ERROR] Download failed
        exit /b 1
    )
) else (
    echo [OK] hugo.exe exists
)

echo.

echo.
echo ====================================================
echo [OK] All tools ready
echo ====================================================

REM Display final version
if exist "%TOOL_PATH%" (
    echo.
    echo Installed version:
    "%TOOL_PATH%" --version 2>nul
)

exit /b 0
