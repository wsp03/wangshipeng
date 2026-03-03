@echo off
REM ====================================================
REM Hugo Teek - Admin Server (Development Mode)
REM ====================================================
REM Starts both backend and frontend development servers
REM ====================================================

setlocal enabledelayedexpansion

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
echo Hugo Teek - Admin Server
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

REM Load environment variables directly from .env file (init-env variables are lost due to endlocal)
if exist ".env" (
    for /f "usebackq delims=" %%L in (".env") do (
        set "line=%%L"
        set "firstchar=!line:~0,1!"
        if not "!firstchar!"=="#" (
            if not "!line!"=="" (
                for /f "tokens=1* delims==" %%A in ("!line!") do (
                    set "varname=%%A"
                    set "varvalue=%%B"
                    for /f "tokens=*" %%C in ("!varname!") do set "varname=%%C"
                    if not "!varname!"=="" (
                        set "!varname!=!varvalue!"
                    )
                )
            )
        )
    )
)

REM Verify critical environment variables
echo.
echo Environment Configuration:
echo   Backend PORT: %HUGO_TEEK_PORT%
echo   Vite PORT: %HUGO_TEEK_VITE_PORT%
echo   HUGO_TEEK_MODE: %HUGO_TEEK_MODE%
echo   ROOT_DIR: %ROOT_DIR%
echo.

if not defined HUGO_TEEK_PORT (
    echo [ERROR] HUGO_TEEK_PORT not set, using default 9888
    set "HUGO_TEEK_PORT=9888"
)

if not defined HUGO_TEEK_VITE_PORT (
    echo [ERROR] HUGO_TEEK_VITE_PORT not set, using default 6173
    set "HUGO_TEEK_VITE_PORT=6173"
)

if not defined HUGO_TEEK_MODE (
    echo [ERROR] HUGO_TEEK_MODE not set, using default debug
    set "HUGO_TEEK_MODE=debug"
)

echo.
echo ====================================================
echo Check Dependencies
echo ====================================================
echo.

REM Check if hugo-teek-tools.exe exists
if not exist "%SCRIPT_DIR%hugo-teek-tools.exe" (
    echo [WARNING] hugo-teek-tools.exe not found
    echo [INFO] Auto-downloading required tools...
    echo.
    call "%SCRIPT_DIR%check-and-install.bat"
    if errorlevel 1 (
        echo [ERROR] Failed to download hugo-teek-tools.exe
        echo.
        echo Please manually download from:
        echo https://download.xxdevops.cn/dist/hugo-teek-tools/win/
        pause
        exit /b 1
    )
    echo.
)

echo [OK] hugo-teek-tools.exe found
echo.

REM Verify hugo-teek-tools.exe can run
"%SCRIPT_DIR%hugo-teek-tools.exe" --version >nul 2>nul
if errorlevel 1 (
    echo [ERROR] hugo-teek-tools.exe cannot be executed
    echo.
    echo Possible reasons:
    echo   1. Antivirus blocking the executable
    echo   2. Corrupted download
    echo   3. Incompatible Windows version
    echo.
    pause
    exit /b 1
)

echo [OK] hugo-teek-tools.exe is executable
echo.

REM Check if Node.js is installed
where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js is not installed or not in PATH
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

echo [OK] Node.js found:
for /f "delims=" %%v in ('node --version 2^>nul') do echo %%v

REM Check if npm is installed
where npm >nul 2>nul
if errorlevel 1 (
    echo [ERROR] npm is not installed or not in PATH
    pause
    exit /b 1
)

echo [OK] npm found:
for /f "delims=" %%v in ('npm --version 2^>nul') do echo %%v

echo.
echo ====================================================
echo Install Frontend Dependencies
echo ====================================================
echo.

if not exist "admin-frontend\node_modules" (
    echo Installing frontend dependencies...
    cd admin-frontend
    call npm install
    if errorlevel 1 (
        echo [ERROR] Failed to install frontend dependencies
        cd ..
        pause
        exit /b 1
    )
    cd ..
    echo [OK] Frontend dependencies installed
) else (
    echo [OK] Frontend dependencies already installed
)

echo.
echo ====================================================
echo Starting Backend Server
echo ====================================================
echo.
echo Configuration:
echo   Port: %HUGO_TEEK_PORT%
echo   Mode: %HUGO_TEEK_MODE%
echo   Log:  .config-server.log
echo.

REM Check if backend is already running (using PowerShell for reliable port checking)
set "PORT_FOUND="
for /f %%p in ('powershell -Command "try { $p = Get-NetTCPConnection -LocalPort %HUGO_TEEK_PORT% -State Listen -ErrorAction SilentlyContinue ^| Select-Object -ExpandProperty OwningProcess; if ($p) { Write-Output $p } } catch { netstat -ano ^| Select-String ':%HUGO_TEEK_PORT%\s.*LISTENING' ^| ForEach-Object { ($_ -split '\s+')[-1] } }" 2^>nul') do (
    set "PORT_FOUND=%%p"
)

if defined PORT_FOUND (
    echo.
    echo [WARNING] Port %HUGO_TEEK_PORT% already in use by process !PORT_FOUND!
    echo.
    choice /C YN /M "Stop existing server and restart?"
    if errorlevel 2 (
        echo Exiting...
        exit /b 1
    )
    echo Stopping process !PORT_FOUND!...
    taskkill /F /PID !PORT_FOUND! >nul 2>nul
    timeout /t 2 /nobreak >nul
)

REM Create temporary batch file to avoid quote nesting issues
set "BACKEND_SCRIPT=%TEMP%\hugo-teek-backend-start.bat"
echo @echo off > "%BACKEND_SCRIPT%"
echo cd /d "%ROOT_DIR%" >> "%BACKEND_SCRIPT%"
echo "%SCRIPT_DIR%hugo-teek-tools.exe" server --port %HUGO_TEEK_PORT% --mode %HUGO_TEEK_MODE% ^> ".config-server.log" 2^>^&1 >> "%BACKEND_SCRIPT%"

echo Starting backend...
start /b "" cmd /c "%BACKEND_SCRIPT%"

REM Wait for backend to start
echo Waiting for backend initialization (3 seconds)...
echo Debug: Backend command uses port %HUGO_TEEK_PORT%
timeout /t 3 /nobreak >nul

REM Verify actual port from log
echo.
echo Verifying backend status...
findstr /C:"管理后台服务启动" .config-server.log >nul 2>nul
if not errorlevel 1 (
    REM Extract actual port from log
    for /f "tokens=*" %%l in ('findstr /C:"管理后台服务启动" .config-server.log') do (
        echo Backend log: %%l
    )
)

REM Check if backend is running on expected port (using PowerShell)
set "BACKEND_RUNNING="
for /f %%i in ('powershell -Command "try { Get-NetTCPConnection -LocalPort %HUGO_TEEK_PORT% -State Listen -ErrorAction SilentlyContinue ^| Out-Null; if ($?) { Write-Output 1 } } catch { netstat -ano ^| Select-String ':%HUGO_TEEK_PORT%\s.*LISTENING' ^| ForEach-Object { 1 } }" 2^>nul') do (
    set "BACKEND_RUNNING=%%i"
)

if not defined BACKEND_RUNNING (
    echo.
    echo [ERROR] Backend failed to start on port %HUGO_TEEK_PORT%
    echo.
    echo Diagnostic Information:
    echo ----------------------------------------

    REM Check if hugo-teek-tools.exe process is running
    tasklist | findstr /I "hugo-teek-tools.exe" >nul 2>nul
    if errorlevel 1 (
        echo [!] hugo-teek-tools.exe is NOT running
        echo     The backend process failed to start or crashed immediately
    ) else (
        echo [OK] hugo-teek-tools.exe process is running
        echo     But not listening on expected port %HUGO_TEEK_PORT%
    )

    echo.
    echo Recent log output (.config-server.log):
    echo ----------------------------------------
    if exist ".config-server.log" (
        powershell -Command "Get-Content .config-server.log -Tail 30 2>$null"
    ) else (
        echo [!] Log file .config-server.log does not exist
        echo     Backend may have failed to start before writing logs
    )
    echo ----------------------------------------
    echo.
    echo Troubleshooting Steps:
    echo   1. Check if port %HUGO_TEEK_PORT% is already in use:
    echo      netstat -ano ^| findstr ":%HUGO_TEEK_PORT%"
    echo.
    echo   2. Verify .env file has correct PORT configuration:
    echo      HUGO_TEEK_PORT=%HUGO_TEEK_PORT%
    echo.
    echo   3. Check if Windows Firewall is blocking hugo-teek-tools.exe
    echo.
    echo   4. Try running backend manually for detailed errors:
    echo      bin\windows\hugo-teek-tools.exe server --port %HUGO_TEEK_PORT%
    echo.
    echo   5. Check .config-server.log for detailed error messages
    echo.
    pause
    exit /b 1
)

echo [OK] Backend started: http://localhost:%HUGO_TEEK_PORT%

REM Test backend health endpoint
echo Testing backend API...
powershell -Command "try { $r = Invoke-WebRequest -Uri 'http://localhost:%HUGO_TEEK_PORT%/ping' -TimeoutSec 2 -UseBasicParsing; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>nul
if errorlevel 1 (
    echo [WARNING] Backend API not responding at http://localhost:%HUGO_TEEK_PORT%/ping
    echo Server may still be initializing...
) else (
    echo [OK] Backend API is responding
)
echo.

echo ====================================================
echo Starting Frontend Development Server
echo ====================================================
echo.
echo Frontend URL: http://localhost:%HUGO_TEEK_VITE_PORT%/admin
echo Backend API: http://localhost:%HUGO_TEEK_PORT%
echo.
echo Press Ctrl+C to stop both servers
echo.

REM Start frontend (blocking)
echo Setting frontend API backend...
set "VITE_API_BACKEND=http://localhost:%HUGO_TEEK_PORT%"
set "PORT=%HUGO_TEEK_VITE_PORT%"

REM Add verification
echo Frontend configuration:
echo   VITE_API_BACKEND=%VITE_API_BACKEND%
echo   PORT=%PORT%
echo.

cd admin-frontend
if errorlevel 1 (
    echo [ERROR] Cannot enter admin-frontend directory
    pause
    exit /b 1
)

echo Starting Vite development server...
REM Explicitly propagate environment variables
set "VITE_API_BACKEND=%VITE_API_BACKEND%" && set "PORT=%PORT%" && call npm run dev

REM This line will only be reached if npm dev exits
cd ..

REM Cleanup on exit (triggered by Ctrl+C)
echo.
echo Stopping servers...

REM Kill backend server by port (using PowerShell for reliable port checking)
for /f %%p in ('powershell -Command "try { Get-NetTCPConnection -LocalPort %HUGO_TEEK_PORT% -State Listen -ErrorAction SilentlyContinue ^| Select-Object -ExpandProperty OwningProcess } catch { netstat -ano ^| Select-String ':%HUGO_TEEK_PORT%\s.*LISTENING' ^| ForEach-Object { ($_ -split '\s+')[-1] } }" 2^>nul') do (
    echo Stopping backend process %%p...
    taskkill /F /PID %%p >nul 2>nul
)

REM Also kill hugo-teek-tools.exe if still running
tasklist | findstr /I "hugo-teek-tools.exe" >nul 2>nul
if not errorlevel 1 (
    echo Stopping hugo-teek-tools.exe...
    taskkill /F /IM hugo-teek-tools.exe >nul 2>nul
)

REM Clean up temporary files
if exist "%BACKEND_SCRIPT%" del "%BACKEND_SCRIPT%" >nul 2>nul

echo [OK] Servers stopped
pause
endlocal
