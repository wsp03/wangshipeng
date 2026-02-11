@echo off
REM ====================================================
REM Hugo Teek - Environment Initialization
REM ====================================================

chcp 65001 >nul 2>&1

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

if not exist "%ENV_EXAMPLE%" (
    echo [ERROR] .env.example file not found
    exit /b 1
)

REM Check if .env exists - if not, create from example
if not exist "%ENV_FILE%" (
    echo Creating .env file from .env.example...
    (for /f "usebackq delims=" %%a in ("%ENV_EXAMPLE%") do (
        set "line=%%a"
        set "line=!line:__PROJECT_ROOT__=%PROJECT_ROOT%!"
        echo !line!
    )) > "%ENV_FILE%"
    echo [OK] .env file created
    echo.
)

echo Loading environment variables...
echo.

REM Clear any existing variables first
set "HUGO_TEEK_BASE_DIR="
set "HUGO_TEEK_SITE_DIR="
set "HUGO_TEEK_DATA_DIR="
set "HUGO_TEEK_STATIC_DIR="
set "HUGO_TEEK_CONTENT_DIR="
set "HUGO_TEEK_CONFIG="
set "HUGO_TEEK_PORT="
set "HUGO_TEEK_HUGO_PORT="
set "HUGO_TEEK_VITE_PORT="
set "HUGO_TEEK_HOST="
set "HUGO_TEEK_MODE="
set "GALLERY_DATA_FILE="
set "ALBUMS_DATA_FILE="
set "GALLERY_UPLOAD_DIR="
set "IMAGE_CONVERT_ENABLED="
set "IMAGE_CONVERT_QUALITY="
set "MENU_DATA_FILE="

REM Parse .env file and set variables directly
REM Skip comments (lines starting with #) and empty lines
for /f "usebackq delims=" %%L in ("%ENV_FILE%") do (
    set "line=%%L"
    set "firstchar=!line:~0,1!"
    REM Skip comments and empty lines
    if not "!firstchar!"=="#" (
        if not "!line!"=="" (
            REM Parse VAR=VALUE format
            for /f "tokens=1* delims==" %%A in ("!line!") do (
                set "varname=%%A"
                set "varvalue=%%B"
                REM Trim trailing spaces from varname
                for /f "tokens=*" %%C in ("!varname!") do set "varname=%%C"
                if not "!varname!"=="" (
                    set "!varname!=!varvalue!"
                )
            )
        )
    )
)

REM Set Windows default ports if not configured
if not defined HUGO_TEEK_HUGO_PORT set "HUGO_TEEK_HUGO_PORT=9090"
if not defined HUGO_TEEK_VITE_PORT set "HUGO_TEEK_VITE_PORT=6173"
if not defined HUGO_TEEK_PORT set "HUGO_TEEK_PORT=9888"

REM Replace forward slashes with backslashes in all path variables
set "HUGO_TEEK_BASE_DIR=!HUGO_TEEK_BASE_DIR:/=\!"

REM Expand HUGO_TEEK_SITE_DIR
if defined HUGO_TEEK_SITE_DIR (
    set "val=!HUGO_TEEK_SITE_DIR!"
    set "val=!val:${HUGO_TEEK_BASE_DIR}=%HUGO_TEEK_BASE_DIR%!"
    set "HUGO_TEEK_SITE_DIR=!val!"
    set "HUGO_TEEK_SITE_DIR=!HUGO_TEEK_SITE_DIR:/=\!"
)

REM Expand HUGO_TEEK_DATA_DIR
if defined HUGO_TEEK_DATA_DIR (
    set "val=!HUGO_TEEK_DATA_DIR!"
    set "val=!val:${HUGO_TEEK_BASE_DIR}=%HUGO_TEEK_BASE_DIR%!"
    set "HUGO_TEEK_DATA_DIR=!val!"
    set "HUGO_TEEK_DATA_DIR=!HUGO_TEEK_DATA_DIR:/=\!"
)

REM Expand HUGO_TEEK_STATIC_DIR
if defined HUGO_TEEK_STATIC_DIR (
    set "val=!HUGO_TEEK_STATIC_DIR!"
    set "val=!val:${HUGO_TEEK_BASE_DIR}=%HUGO_TEEK_BASE_DIR%!"
    set "HUGO_TEEK_STATIC_DIR=!val!"
    set "HUGO_TEEK_STATIC_DIR=!HUGO_TEEK_STATIC_DIR:/=\!"
)

REM Expand HUGO_TEEK_CONTENT_DIR
if defined HUGO_TEEK_CONTENT_DIR (
    set "val=!HUGO_TEEK_CONTENT_DIR!"
    set "val=!val:${HUGO_TEEK_BASE_DIR}=%HUGO_TEEK_BASE_DIR%!"
    set "HUGO_TEEK_CONTENT_DIR=!val!"
    set "HUGO_TEEK_CONTENT_DIR=!HUGO_TEEK_CONTENT_DIR:/=\!"
)

REM Expand HUGO_TEEK_CONFIG
if defined HUGO_TEEK_CONFIG (
    set "val=!HUGO_TEEK_CONFIG!"
    set "val=!val:${HUGO_TEEK_BASE_DIR}=%HUGO_TEEK_BASE_DIR%!"
    set "HUGO_TEEK_CONFIG=!val!"
    set "HUGO_TEEK_CONFIG=!HUGO_TEEK_CONFIG:/=\!"
)

REM Expand GALLERY_DATA_FILE
if defined GALLERY_DATA_FILE (
    set "val=!GALLERY_DATA_FILE!"
    set "val=!val:${HUGO_TEEK_DATA_DIR}=%HUGO_TEEK_DATA_DIR%!"
    set "GALLERY_DATA_FILE=!val!"
    set "GALLERY_DATA_FILE=!GALLERY_DATA_FILE:/=\!"
)

REM Expand ALBUMS_DATA_FILE
if defined ALBUMS_DATA_FILE (
    set "val=!ALBUMS_DATA_FILE!"
    set "val=!val:${HUGO_TEEK_DATA_DIR}=%HUGO_TEEK_DATA_DIR%!"
    set "ALBUMS_DATA_FILE=!val!"
    set "ALBUMS_DATA_FILE=!ALBUMS_DATA_FILE:/=\!"
)

REM Expand GALLERY_UPLOAD_DIR
if defined GALLERY_UPLOAD_DIR (
    set "val=!GALLERY_UPLOAD_DIR!"
    set "val=!val:${HUGO_TEEK_STATIC_DIR}=%HUGO_TEEK_STATIC_DIR%!"
    set "GALLERY_UPLOAD_DIR=!val!"
    set "GALLERY_UPLOAD_DIR=!GALLERY_UPLOAD_DIR:/=\!"
)

REM Expand MENU_DATA_FILE
if defined MENU_DATA_FILE (
    set "val=!MENU_DATA_FILE!"
    set "val=!val:${HUGO_TEEK_DATA_DIR}=%HUGO_TEEK_DATA_DIR%!"
    set "MENU_DATA_FILE=!val!"
    set "MENU_DATA_FILE=!MENU_DATA_FILE:/=\!"
)

if not defined HUGO_TEEK_BASE_DIR (
    echo [ERROR] HUGO_TEEK_BASE_DIR not set
    exit /b 1
)

if not defined HUGO_TEEK_DATA_DIR (
    echo [ERROR] HUGO_TEEK_DATA_DIR not set
    exit /b 1
)

echo [OK] Environment variables loaded
echo.
echo Key Configuration:
echo   BASE_DIR: %HUGO_TEEK_BASE_DIR%
echo   DATA_DIR: %HUGO_TEEK_DATA_DIR%
echo   Backend PORT: %HUGO_TEEK_PORT%
echo   Hugo PORT: %HUGO_TEEK_HUGO_PORT%
echo   Vite PORT: %HUGO_TEEK_VITE_PORT%
echo.

REM Create directories if needed
if not exist "%HUGO_TEEK_DATA_DIR%" (
    mkdir "%HUGO_TEEK_DATA_DIR%"
)
if not exist "%GALLERY_UPLOAD_DIR%" (
    mkdir "%GALLERY_UPLOAD_DIR%"
)

exit /b 0
