@echo off
chcp 65001 >nul
title Kham Pha Trai Dat 3D - Khoi Dong Ung Dung
setlocal EnableExtensions
set "APP_DIR=%~dp0"
set "APP_URL=http://127.0.0.1:8765/index.html?v=20261220_webp"

echo ============================================================================
echo   KHAM PHA TRAI DAT 3D - PHONG THU 10 GIONG DOC AI CHUYEN NGHIEP
echo ============================================================================
echo.
echo [1/2] Kiem tra may chu 10 giong doc AI tai http://127.0.0.1:8765 ...

call :check_health
if not errorlevel 1 (
    echo       May chu AI Neural TTS da san sang.
    goto :open_browser
)

call :find_python
if not defined PY_CMD (
    echo [LOI] Khong tim thay Python hop le (da bo qua stub WindowsApps).
    echo       Vui long cai dat Python 3.10+ va chay lai.
    if /I not "%~1"=="--no-pause" pause
    exit /b 1
)

echo       Dang khoi dong may chu AI Neural TTS bang: %PY_CMD%
start "AI Neural TTS Server" /min %PY_CMD% -X utf8 "%APP_DIR%ai_tts_server.py"

set /a RETRY=0
:wait_server
call :check_health
if not errorlevel 1 (
    echo       May chu AI Neural TTS da khoi dong thanh cong.
    goto :open_browser
)
set /a RETRY+=1
if %RETRY% GEQ 20 (
    echo [LOI] Khong khoi dong duoc may chu http://127.0.0.1:8765.
    echo       Kiem tra xem cong 8765 co dang bi ung dung khac chiem khong.
    if /I not "%~1"=="--no-pause" pause
    exit /b 1
)
ping -n 2 127.0.0.1 >nul
goto :wait_server

:open_browser
echo [2/2] Dang mo ung dung Kham Pha Trai Dat 3D tren trinh duyet...
if /I not "%~1"=="--no-browser" (
    start "" "%APP_URL%"
)

echo.
echo Hoan tat! May chu AI dang chay tai http://127.0.0.1:8765
echo Link ung dung: %APP_URL%
if /I "%~1"=="--no-pause" exit /b 0
ping -n 3 127.0.0.1 >nul
exit /b 0

:check_health
curl.exe -fsS --max-time 1 "http://127.0.0.1:8765/api/health" 2>nul | findstr /I /C:"\"ok\":true" /C:"\"ok\": true" >nul
exit /b %errorlevel%

:find_python
set "PY_CMD="
for %%P in (
    "%LocalAppData%\Programs\Python\Python312\python.exe"
    "%LocalAppData%\Programs\Python\Python311\python.exe"
    "%LocalAppData%\Programs\Python\Python310\python.exe"
) do (
    if not defined PY_CMD if exist "%%~P" set PY_CMD="%%~P"
)
if defined PY_CMD exit /b 0

where.exe py >nul 2>&1
if not errorlevel 1 (
    set "PY_CMD=py -3"
    exit /b 0
)

for /f "delims=" %%I in ('where.exe python 2^>nul') do (
    if not defined PY_CMD (
        echo "%%I" | findstr /I /C:"WindowsApps" >nul
        if errorlevel 1 set PY_CMD="%%I"
    )
)
exit /b 0
