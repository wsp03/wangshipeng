@echo off
REM ====================================================
REM Hugo Teek - Environment Initialization
REM ====================================================
REM Purpose:
REM 1. Create .env from .env.example if not exists
REM 2. Auto-detect project root and replace __PROJECT_ROOT__
REM 3. Set all environment variables for current session
REM ====================================================

REM Set console encoding to UTF-8 (suppress errors on systems that don't support it)
chcp 65001 >nul 2>&1
if errorlevel 1 (
    echo [WARNING] Could not set UTF-8 encoding - some characters may display incorrectly
)

setlocal enabledelayedexpansion

REM Get script directory and navigate to project root
set SCRIPT_DIR=%~dp0
cd /d "%SCRIPT_DIR%..\..\"
if errorlevel 1 (
    echo [ERROR] Cannot navigate to project root
    exit /b 1
)

set PROJECT_ROOT=%CD%
echo Project Root: %PROJECT_ROOT%
echo.

set ENV_FILE=%PROJECT_ROOT%\.env
set ENV_EXAMPLE=%PROJECT_ROOT%\.env.example

REM Check if .env.example exists
if not exist "%ENV_EXAMPLE%" (
    echo [ERROR] .env.example file not found
    exit /b 1
)

REM Check if .env exists - if not, create from example
if not exist "%ENV_FILE%" (
    echo Creating .env file from .env.example...

    REM Read .env.example and replace __PROJECT_ROOT__
    (for /f "usebackq delims=" %%a in ("%ENV_EXAMPLE%") do (
        set "line=%%a"
        set "line=!line:__PROJECT_ROOT__=%PROJECT_ROOT%!"
        echo !line!
    )) > "%ENV_FILE%"

    echo [OK] .env file created
    echo.
) else (
    echo Syncing .env with .env.example...
    echo.

    REM Backup existing .env
    copy "%ENV_FILE%" "%ENV_FILE%.backup" >nul 2>&1

    REM Extract variable names from .env.example
    REM Use current directory if TEMP is not set
    if not defined TEMP set TEMP=%CD%
    set TEMP_VARS=%TEMP%\env_vars_%RANDOM%.txt
    (for /f "usebackq tokens=1 delims==" %%a in ("%ENV_EXAMPLE%") do (
        set "line=%%a"
        if not "!line:~0,1!"=="#" if not "!line!"=="" (
            echo %%a
        )
    )) > "%TEMP_VARS%" 2>nul

    REM Check each variable and add if missing
    set ADDED_COUNT=0

    REM Only process if temp file exists and has content
    if exist "%TEMP_VARS%" (
        for /f "usebackq" %%v in ("%TEMP_VARS%") do (
            findstr /b /c:"%%v=" "%ENV_FILE%" >nul 2>&1
            if errorlevel 1 (
                REM Variable not found in .env, add it
                for /f "usebackq delims=" %%l in (`findstr /b /c:"%%v=" "%ENV_EXAMPLE%"`) do (
                    set "line=%%l"
                    set "line=!line:__PROJECT_ROOT__=%PROJECT_ROOT%!"
                    echo !line! >> "%ENV_FILE%"
                    set /a ADDED_COUNT+=1
                    echo [+] Added: %%v
                )
            )
        ) 2>nul
    )

    del "%TEMP_VARS%" >nul 2>&1

    if !ADDED_COUNT! equ 0 (
        echo [OK] .env is up to date (no new variables)
    ) else (
        echo [OK] Added !ADDED_COUNT! new variable(s) to .env
    )
    echo.
)

REM Load environment variables from .env
echo Loading environment variables...
echo.

REM 第一次遍历：读取所有变量的原始值（不展开）
for /f "usebackq tokens=1,* delims==" %%a in ("%ENV_FILE%") do (
    set "line=%%a"
    REM 跳过注释和空行
    if not "!line:~0,1!"=="#" if not "!line!"=="" (
        set "%%a=%%b"
    )
)

REM 第二次遍历：展开所有变量引用（${VAR} -> %VAR%）
for /f "usebackq tokens=1,* delims==" %%a in ("%ENV_FILE%") do (
    set "line=%%a"
    if not "!line:~0,1!"=="#" if not "!line!"=="" (
        set "var=%%a"
        set "val=%%b"

        REM 替换路径分隔符（/ -> \）
        set "val=!val:/=\!"

        REM 展开 ${HUGO_TEEK_BASE_DIR}
        call set "val=%%val:${HUGO_TEEK_BASE_DIR}=%HUGO_TEEK_BASE_DIR%%%"
        call set "val=%%val:${HUGO_TEEK_SITE_DIR}=%HUGO_TEEK_SITE_DIR%%%"
        call set "val=%%val:${HUGO_TEEK_DATA_DIR}=%HUGO_TEEK_DATA_DIR%%%"
        call set "val=%%val:${HUGO_TEEK_STATIC_DIR}=%HUGO_TEEK_STATIC_DIR%%%"
        call set "val=%%val:${HUGO_TEEK_CONTENT_DIR}=%HUGO_TEEK_CONTENT_DIR%%%"

        REM 更新变量
        set "!var!=!val!"
    )
)

REM 第三次遍历：展开复合变量（依赖于前面已展开的变量）
for /f "usebackq tokens=1,* delims==" %%a in ("%ENV_FILE%") do (
    set "line=%%a"
    if not "!line:~0,1!"=="#" if not "!line!"=="" (
        set "var=%%a"
        set "val=%%b"

        REM 展开复合变量（这些变量在 .env 中引用了其他变量）
        call set "val=%%val:${HUGO_TEEK_CONFIG}=%HUGO_TEEK_CONFIG%%%"
        call set "val=%%val:${GALLERY_DATA_FILE}=%GALLERY_DATA_FILE%%%"
        call set "val=%%val:${ALBUMS_DATA_FILE}=%ALBUMS_DATA_FILE%%%"
        call set "val=%%val:${GALLERY_UPLOAD_DIR}=%GALLERY_UPLOAD_DIR%%%"
        call set "val=%%val:${MENU_DATA_FILE}=%MENU_DATA_FILE%%%"

        REM 更新变量
        set "!var!=!val!"
    )
)

REM Validate critical variables were set
if not defined HUGO_TEEK_BASE_DIR (
    echo [ERROR] HUGO_TEEK_BASE_DIR not set - .env file may be corrupted
    pause
    exit /b 1
)

if not defined HUGO_TEEK_DATA_DIR (
    echo [ERROR] HUGO_TEEK_DATA_DIR not set - variable expansion failed
    pause
    exit /b 1
)

echo [OK] Environment variables loaded successfully
echo.

echo Key Configuration:
echo   BASE_DIR: %HUGO_TEEK_BASE_DIR%
echo   DATA_DIR: %HUGO_TEEK_DATA_DIR%
echo   STATIC_DIR: %HUGO_TEEK_STATIC_DIR%
echo   GALLERY_DATA: %GALLERY_DATA_FILE%
echo   ALBUMS_DATA: %ALBUMS_DATA_FILE%
echo   PORT: %HUGO_TEEK_PORT%
echo.

REM Verify key directories exist
echo Verifying directories...

if not exist "%HUGO_TEEK_DATA_DIR%" (
    echo [WARNING] Data directory does not exist, creating: %HUGO_TEEK_DATA_DIR%
    mkdir "%HUGO_TEEK_DATA_DIR%"
)

if not exist "%GALLERY_UPLOAD_DIR%" (
    echo [WARNING] Upload directory does not exist, creating: %GALLERY_UPLOAD_DIR%
    mkdir "%GALLERY_UPLOAD_DIR%"
)

echo [OK] Environment initialization complete
echo.

REM Export variables to parent scope using proper single-line syntax
endlocal & set "HUGO_TEEK_BASE_DIR=%HUGO_TEEK_BASE_DIR%" & set "HUGO_TEEK_SITE_DIR=%HUGO_TEEK_SITE_DIR%" & set "HUGO_TEEK_DATA_DIR=%HUGO_TEEK_DATA_DIR%" & set "HUGO_TEEK_STATIC_DIR=%HUGO_TEEK_STATIC_DIR%" & set "HUGO_TEEK_CONTENT_DIR=%HUGO_TEEK_CONTENT_DIR%" & set "HUGO_TEEK_CONFIG=%HUGO_TEEK_CONFIG%" & set "HUGO_TEEK_PORT=%HUGO_TEEK_PORT%" & set "HUGO_TEEK_HOST=%HUGO_TEEK_HOST%" & set "HUGO_TEEK_MODE=%HUGO_TEEK_MODE%" & set "GALLERY_DATA_FILE=%GALLERY_DATA_FILE%" & set "ALBUMS_DATA_FILE=%ALBUMS_DATA_FILE%" & set "GALLERY_UPLOAD_DIR=%GALLERY_UPLOAD_DIR%" & set "IMAGE_CONVERT_ENABLED=%IMAGE_CONVERT_ENABLED%" & set "IMAGE_CONVERT_QUALITY=%IMAGE_CONVERT_QUALITY%" & set "MENU_DATA_FILE=%MENU_DATA_FILE%"

REM Always pause to allow user to see output
REM (Other scripts like start.bat, build.bat will handle their own pause)
pause

exit /b 0
