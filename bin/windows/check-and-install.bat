@echo off
REM ====================================================
REM Hugo Teek Tools - Simple Auto Download
REM ====================================================

setlocal enabledelayedexpansion

set "BASE_URL=https://download.xxdevops.cn/dist/hugo-teek-tools/win"
set "BIN_DIR=bin\windows"

REM Navigate to project root
set SCRIPT_DIR=%~dp0
cd /d "%SCRIPT_DIR%..\..\"

REM Create bin directory if not exists
if not exist "%BIN_DIR%" mkdir "%BIN_DIR%"

REM Check and download hugo-teek-tools.exe
if not exist "%BIN_DIR%\hugo-teek-tools.exe" (
    echo [*] Downloading hugo-teek-tools.exe...
    curl -L -o "%BIN_DIR%\hugo-teek-tools.exe" "%BASE_URL%/hugo-teek-tools.exe" 2>nul
    if exist "%BIN_DIR%\hugo-teek-tools.exe" (
        for %%A in ("%BIN_DIR%\hugo-teek-tools.exe") do (
            if %%~zA GTR 10240 (
                echo [OK] hugo-teek-tools.exe downloaded
            ) else (
                echo [ERROR] Download failed or file too small
                del "%BIN_DIR%\hugo-teek-tools.exe" 2>nul
                exit /b 1
            )
        )
    ) else (
        echo [ERROR] Download failed
        exit /b 1
    )
)

REM Check and download hugo.exe
if not exist "%BIN_DIR%\hugo.exe" (
    echo [*] Downloading hugo.exe...
    curl -L -o "%BIN_DIR%\hugo.exe" "%BASE_URL%/hugo.exe" 2>nul
    if exist "%BIN_DIR%\hugo.exe" (
        for %%A in ("%BIN_DIR%\hugo.exe") do (
            if %%~zA GTR 1048576 (
                echo [OK] hugo.exe downloaded
            ) else (
                echo [ERROR] Download failed or file too small
                del "%BIN_DIR%\hugo.exe" 2>nul
                exit /b 1
            )
        )
    ) else (
        echo [ERROR] Download failed
        exit /b 1
    )
)

REM Check and download pagefind.exe
if not exist "%BIN_DIR%\pagefind.exe" (
    echo [*] Downloading pagefind.exe...
    curl -L -o "%BIN_DIR%\pagefind.exe" "%BASE_URL%/pagefind.exe" 2>nul
    if exist "%BIN_DIR%\pagefind.exe" (
        for %%A in ("%BIN_DIR%\pagefind.exe") do (
            if %%~zA GTR 102400 (
                echo [OK] pagefind.exe downloaded
            ) else (
                echo [ERROR] Download failed or file too small
                del "%BIN_DIR%\pagefind.exe" 2>nul
                exit /b 1
            )
        )
    ) else (
        echo [ERROR] Download failed
        exit /b 1
    )
)

echo [OK] All tools ready
exit /b 0
