@echo off
REM ====================================================
REM Hugo Teek - Development Server
REM ====================================================

setlocal

REM Navigate to project root
set SCRIPT_DIR=%~dp0
cd /d "%SCRIPT_DIR%..\..\"
if errorlevel 1 (
    echo [ERROR] Cannot change to project root directory
    echo Script location: %SCRIPT_DIR%
    echo Current directory: %CD%
    pause
    exit /b 1
)
set ROOT_DIR=%CD%

echo ====================================================
echo Hugo Teek - Development Server
echo ====================================================
echo Project directory: %ROOT_DIR%
echo.

REM Check and install tools (pass through any arguments like --force)
call "%SCRIPT_DIR%check-and-install.bat" %*
if errorlevel 1 (
    echo.
    echo [ERROR] Tool check failed
    pause
    exit /b 1
)

REM Check and initialize config file
if not exist "config.yaml" (
    if not exist "tools\config.yaml" (
        echo.
        echo ====================================================
        echo Initialize Config File
        echo ====================================================
        echo.
        echo Config file not found, creating default config...

        REM Try to copy from example first
        if exist "config.yaml.example" (
            echo Copying from config.yaml.example...
            copy config.yaml.example config.yaml >nul
            if exist "config.yaml" (
                echo Config file created from example
            ) else (
                echo Failed to copy, trying init command...
                bin\windows\hugo-teek-tools.exe init
            )
        ) else (
            echo Running hugo-teek-tools init...
            bin\windows\hugo-teek-tools.exe init
        )

        if not exist "config.yaml" (
            if not exist "tools\config.yaml" (
                echo [ERROR] Config file creation failed
                echo Please manually copy: copy config.yaml.example config.yaml
                pause
                exit /b 1
            )
        )
        echo.
    )
)

REM Ensure tools\config.yaml exists (for hugo-teek-tools to find)
if exist "config.yaml" (
    if not exist "tools\config.yaml" (
        echo [*] Copying config.yaml to tools\config.yaml...
        if not exist "tools" mkdir "tools"
        copy config.yaml tools\config.yaml >nul 2>nul
    )
) else if exist "tools\config.yaml" (
    echo [*] Using config from tools\config.yaml
) else (
    echo [ERROR] No config file found
    echo Please run: copy config.yaml.example config.yaml
    pause
    exit /b 1
)

echo ====================================================
echo Clean Old Files
echo ====================================================
echo.

bin\windows\hugo-teek-tools.exe clean

echo.
echo ====================================================
echo Generate Data
echo ====================================================
echo.

REM Fix Front Matter
echo [1/6] Fix Front Matter...
bin\windows\hugo-teek-tools.exe frontmatter

REM Generate Permalink
echo [2/6] Generate Permalink...
bin\windows\hugo-teek-tools.exe permalink

REM Generate Sidebar Order
echo [3/6] Generate Sidebar Order...
bin\windows\hugo-teek-tools.exe sidebar

REM Generate Index Pages
echo [4/6] Generate Index Pages...
bin\windows\hugo-teek-tools.exe index

REM VitePress Syntax Conversion
echo [5/6] VitePress Syntax Conversion...
bin\windows\hugo-teek-tools.exe convert

REM Document Analysis
echo [6/6] Document Analysis...
bin\windows\hugo-teek-tools.exe analysis

echo.
echo ====================================================
echo Start Development Server
echo ====================================================
echo.
echo Access URL: http://localhost:8080
echo Press Ctrl+C to stop server
echo.

bin\windows\hugo.exe server --source=hugo-teek-site --contentDir=.content-vp-converted --bind=0.0.0.0 --port=8080 --buildDrafts
if errorlevel 1 (
    echo.
    echo [ERROR] Hugo server failed to start
    pause
    exit /b 1
)

echo.
echo Server stopped
pause
endlocal
