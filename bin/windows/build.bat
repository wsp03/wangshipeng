@echo off
REM ====================================================
REM Hugo Teek - Production Build
REM ====================================================

setlocal

REM Navigate to project root
set SCRIPT_DIR=%~dp0
cd /d "%SCRIPT_DIR%..\..\"
set ROOT_DIR=%CD%

echo ====================================================
echo Hugo Teek - Production Build
echo ====================================================
echo.

REM Check and install tools
call "%SCRIPT_DIR%check-and-install.bat"
if errorlevel 1 (
    echo.
    echo [ERROR] Tool check failed
    pause
    exit /b 1
)

REM Check and initialize config file (same logic as start.bat)
if not exist "config.yaml" (
    if not exist "tools\config.yaml" (
        echo.
        echo ====================================================
        echo Initialize Config File
        echo ====================================================
        echo.
        if exist "config.yaml.example" (
            echo Copying from config.yaml.example...
            copy config.yaml.example config.yaml >nul
        ) else (
            echo Running hugo-teek-tools init...
            bin\windows\hugo-teek-tools.exe init
        )
        if not exist "config.yaml" if not exist "tools\config.yaml" (
            echo [ERROR] Config file creation failed
            pause
            exit /b 1
        )
        echo.
    )
)

REM Ensure tools\config.yaml exists
if exist "config.yaml" (
    if not exist "tools\config.yaml" (
        if not exist "tools" mkdir "tools"
        copy config.yaml tools\config.yaml >nul 2>nul
    )
) else if not exist "tools\config.yaml" (
    echo [ERROR] No config file found
    pause
    exit /b 1
)

echo ====================================================
echo Execute Build Process
echo ====================================================
echo.

REM Execute full build process
bin\windows\hugo-teek-tools.exe build
if errorlevel 1 (
    echo.
    echo [ERROR] Build process failed
    pause
    exit /b 1
)

echo.
echo ====================================================
echo Build Site
echo ====================================================
echo.

bin\windows\hugo.exe --source=hugo-teek-site --contentDir=.content-vp-converted --minify
if errorlevel 1 (
    echo [ERROR] Site build failed
    pause
    exit /b 1
)

echo.
echo ====================================================
echo Generate Search Index
echo ====================================================
echo.

bin\windows\pagefind.exe --site hugo-teek-site\public --output-subdir _pagefind
if errorlevel 1 (
    echo [ERROR] Search index generation failed
    pause
    exit /b 1
)

echo.
echo ====================================================
echo Build Complete!
echo ====================================================
echo.
echo Output directory: hugo-teek-site\public
echo.
pause
