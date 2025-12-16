@echo off
REM ====================================================
REM Hugo Teek - 配置中心（生产模式）
REM ====================================================
REM 使用 hugo-teek-tools server 命令启动配置中心
REM 如果前端已打包（admin-dist 存在），则提供完整的 Web 界面
REM 否则仅提供 API 服务
REM ====================================================

setlocal

REM Navigate to project root
set SCRIPT_DIR=%~dp0
cd /d "%SCRIPT_DIR%..\..\"
if errorlevel 1 (
    echo [ERROR] Cannot change to project root directory
    pause
    exit /b 1
)
set ROOT_DIR=%CD%

echo ====================================================
echo Hugo Teek - 配置中心（生产模式）
echo ====================================================
echo Project directory: %ROOT_DIR%
echo.

REM Initialize environment variables
echo Initializing environment...
call "%SCRIPT_DIR%init-env.bat"
if errorlevel 1 (
    echo [ERROR] Environment initialization failed
    pause
    exit /b 1
)

REM Check if frontend is built
if not exist "admin-dist" (
    echo.
    echo [警告] admin-dist 不存在，仅启动后端 API
    echo        如需 Web 界面，请先运行: cd admin-frontend ^&^& npm run build
    echo.
) else (
    echo [OK] 前端已打包: admin-dist/
)

echo.
echo ====================================================
echo Starting Configuration Center
echo ====================================================
echo.
echo 服务地址: http://localhost:%HUGO_TEEK_PORT%/admin
echo API 地址: http://localhost:%HUGO_TEEK_PORT%/api/v1
echo.
echo Press Ctrl+C to stop the server
echo.

REM Start server using hugo-teek-tools
"%SCRIPT_DIR%hugo-teek-tools.exe" server --port %HUGO_TEEK_PORT% --mode release

echo.
echo [OK] Server stopped
pause
endlocal
