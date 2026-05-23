@echo off
setlocal

echo === Mandarin-Speech-Trainer Build ===
echo.

echo [1/5] Rebuilding native modules for Electron...
call npx @electron/rebuild
if %errorlevel% neq 0 (
    echo ERROR: @electron/rebuild failed
    exit /b 1
)
echo Done.
echo.

echo [2/5] Compiling TypeScript...
npx tsc
if %errorlevel% neq 0 (
    echo ERROR: TypeScript compilation failed
    exit /b 1
)
echo Done.
echo.

echo [3/5] Building Electron app...
npx electron-builder --win --dir
if %errorlevel% neq 0 (
    echo ERROR: Electron build failed
    exit /b 1
)
echo Done.
echo.

echo [4/5] Cleaning unnecessary files...
set DIST_DIR=dist\Mandarin-Speech-Trainer-win-unpacked

if exist "%DIST_DIR%\builder-debug.yml" del "%DIST_DIR%\builder-debug.yml"
if exist "%DIST_DIR%\builder-effective-config.yaml" del "%DIST_DIR%\builder-effective-config.yaml"
if exist "%DIST_DIR%\bundle.css" del "%DIST_DIR%\bundle.css"
if exist "%DIST_DIR%\bundle.css.map" del "%DIST_DIR%\bundle.css.map"
if exist "%DIST_DIR%\bundle.js.map" del "%DIST_DIR%\bundle.js.map"
echo Done.
echo.

echo [5/5] Creating zip archive...
set ZIP_FILE=dist\Mandarin-Speech-Trainer-0.9.0.zip

if exist "%ZIP_FILE%" del "%ZIP_FILE%"
powershell -Command "Compress-Archive -Path '%DIST_DIR%\*' -DestinationPath '%ZIP_FILE%' -Force"
if %errorlevel% neq 0 (
    echo ERROR: Zip creation failed
    exit /b 1
)
echo Done.
echo.

echo === Build complete ===
echo Output: %ZIP_FILE%
for %%F in ("%ZIP_FILE%") do echo Size: !$$/1MB! MB
echo.
echo Next steps:
echo   1. Test the extracted app
echo   2. Upload %ZIP_FILE% as a GitHub Release attachment
echo   3. Update README download link
pause
