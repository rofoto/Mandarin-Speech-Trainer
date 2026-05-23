@echo off
setlocal enabledelayedexpansion

:: ============================================================
:: Mandarin Flash - Full Build Script
:: ============================================================
:: Usage: BUILD_ALL.bat [options]
::   --desktop       Build desktop (Windows) only
::   --android       Build Android only
::   --help          Show usage
::
:: Default (no args): builds both desktop and Android
:: ============================================================

set "SCRIPT_DIR=%~dp0"
set "VERSION=1.0.0"
set "DESKTOP_OUTPUT=dist\Mandarin Flash Setup %VERSION%.exe"
set "ANDROID_OUTPUT=android\app\build\outputs\apk\release\app-release.apk"

set "BUILD_DESKTOP=0"
set "BUILD_ANDROID=0"

:: Parse arguments
if "%~1"=="--help" goto :show_help
if "%~1"=="--desktop" goto :run_desktop
if "%~1"=="--android" goto :run_android

:: Default: build both
set "BUILD_DESKTOP=1"
set "BUILD_ANDROID=1"
goto :start_build

:: ============================================================
:: Show usage
:: ============================================================
:show_help
echo.
echo === Mandarin Flash - Build Script ===
echo.
echo Usage: BUILD_ALL.bat [options]
echo.
echo   --desktop       Build desktop (Windows) only
echo   --android       Build Android only
echo   --help          Show this help message
echo.
echo Default (no args): builds both desktop and Android
echo.
echo Prerequisites:
echo   - Node.js 18+
echo   - Java JDK 17+
echo   - Android SDK / Android Studio
echo   - Capacitor CLI (npx cap)
echo   - Electron (npm installed)
echo.
exit /b 0

:: ============================================================
:: Build desktop only
:: ============================================================
:run_desktop
set "BUILD_DESKTOP=1"
set "BUILD_ANDROID=0"
goto :start_build

:: ============================================================
:: Build Android only
:: ============================================================
:run_android
set "BUILD_DESKTOP=0"
set "BUILD_ANDROID=1"
goto :start_build

:: ============================================================
:: Prerequisite checks
:: ============================================================
:check_deps
echo.
echo [Check] Verifying prerequisites...
echo.

where node >nul 2>&1
if %errorlevel% neq 0 goto :err_node
echo [OK]    Node.js found.

where npx >nul 2>&1
if %errorlevel% neq 0 goto :err_npx
echo [OK]    npx found.

where java >nul 2>&1
if %errorlevel% neq 0 (
    echo [WARN]  Java not found. Android build will fail.
    echo         https://developer.android.com/studio
) else (
    echo [OK]    Java found.
)

where javac >nul 2>&1
if %errorlevel% neq 0 (
    echo [WARN]  javac not found. Android build may fail.
)
echo.
goto :eof

:err_node
echo [ERROR] Node.js not found. Please install Node.js 18+ first.
echo         https://nodejs.org/
echo.
exit /b 1

:err_npx
echo [ERROR] npx not found. Node.js may not be in PATH.
echo.
exit /b 1

:: ============================================================
:: Start build
:: ============================================================
:start_build
call :check_deps

echo [Step 1/5] Cleaning output directories...
echo.

if %BUILD_DESKTOP%==1 (
    if exist "dist\win-unpacked\" rmdir /s /q "dist\win-unpacked"
    if exist "dist\Mandarin Flash Setup" del /q /f "dist\Mandarin Flash Setup*" >nul 2>&1
    echo [OK]    Desktop output cleaned.
)

if %BUILD_ANDROID%==1 (
    if exist "android-web\bundle.js" del /q /f "android-web\bundle.js" >nul 2>&1
    if exist "android-web\bundle.js.map" del /q /f "android-web\bundle.js.map" >nul 2>&1
    echo [OK]    Android web output cleaned.
)
echo.

echo [Step 2/5] Compiling TypeScript...
echo.
cd /d "%SCRIPT_DIR%"
call npx tsc
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] TypeScript compilation failed.
    echo         Fix the errors above and try again.
    echo.
    exit /b 1
)
echo [OK]    TypeScript compiled successfully.
echo.

if %BUILD_DESKTOP%==1 goto :build_desktop
if %BUILD_ANDROID%==1 goto :build_android
goto :summary

:: ============================================================
:: Desktop build
:: ============================================================
:build_desktop
echo [Step 3/6] Rebuilding native modules for Electron...
echo.
cd /d "%SCRIPT_DIR%"
call npx @electron/rebuild
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] @electron/rebuild failed.
    echo         Fix the errors above and try again.
    echo.
    exit /b 1
)
echo [OK]    Native modules rebuilt successfully.
echo.

echo [Step 4/6] Building Windows desktop app...
echo.
cd /d "%SCRIPT_DIR%"
call npm run build:electron
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Electron build failed.
    echo         Fix the errors above and try again.
    echo.
    goto :build_android
)
echo [OK]    Desktop build completed.
echo.

if exist "%DESKTOP_OUTPUT%" (
    for %%F in ("%DESKTOP_OUTPUT%") do set "DESK_SIZE=%%~zF"
    set /a DESK_MB=!DESK_SIZE! / 1048576
    echo [Info]  Desktop installer:
    echo         Path: %DESKTOP_OUTPUT%
    echo         Size: !DESK_MB! MB
    echo.
) else (
    echo [WARN]  Installer not found at expected path:
    echo         %DESKTOP_OUTPUT%
    echo         Check the dist/ directory for the output file.
    echo.
)
goto :build_android

:: ============================================================
:: Android build
:: ============================================================
:build_android
if %BUILD_ANDROID%==0 goto :summary

echo [Step 5/6] Building Android app...
echo.

echo  [5a]    Bundling React for Android...
cd /d "%SCRIPT_DIR%"
call npx esbuild src/index-capacitor.tsx --bundle --outfile=android-web/bundle.js --format=iife --target=chrome90 --jsx=transform
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] esbuild bundling failed.
    echo         Fix the errors above and try again.
    echo.
    goto :summary
)
echo [OK]    Bundling complete.

echo  [5b]    Syncing Capacitor...
call npx cap sync
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Capacitor sync failed.
    echo         Fix the errors above and try again.
    echo.
    goto :summary
)
echo [OK]    Sync complete.

echo  [5c]    Building Android APK...
call npx cap build android
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Android build failed.
    echo         Check Android Studio for details.
    echo.
    goto :summary
)
echo [OK]    Android build completed.
echo.

if exist "%ANDROID_OUTPUT%" (
    for %%F in ("%ANDROID_OUTPUT%") do set "AND_SIZE=%%~zF"
    set /a AND_MB=!AND_SIZE! / 1048576
    echo [Info]  Android APK:
    echo         Path: %ANDROID_OUTPUT%
    echo         Size: !AND_MB! MB
    echo.
) else (
    echo [WARN]  APK not found at expected path:
    echo         %ANDROID_OUTPUT%
    echo         Check android/app/build/outputs/apk/ for the output file.
    echo.
)
goto :summary

:: ============================================================
:: Summary
:: ============================================================
:summary
echo ============================================
echo   Build Complete
echo ============================================
echo.

if %BUILD_DESKTOP%==1 (
    if exist "%DESKTOP_OUTPUT%" (
        echo [OK]  Desktop: %DESKTOP_OUTPUT%
    ) else (
        echo [WARN] Desktop: Build may have issues (installer not found)
    )
)

if %BUILD_ANDROID%==1 (
    if exist "%ANDROID_OUTPUT%" (
        echo [OK]  Android: %ANDROID_OUTPUT%
    ) else (
        echo [WARN] Android: Build may have issues (APK not found)
    )
)

echo.
echo Done.
echo.
exit /b 0
