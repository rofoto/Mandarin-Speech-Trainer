# Mandarin Flash - Build Script
# Run: powershell -ExecutionPolicy Bypass -File scripts/build-app.ps1

$ErrorActionPreference = 'Stop'
Write-Host "=== Mandarin Flash Build ===" -ForegroundColor Cyan

# Step 1: TypeScript compile
Write-Host "`n[1/4] Compiling TypeScript..." -ForegroundColor Yellow
npx tsc
if ($LASTEXITCODE -ne 0) { Write-Error "TypeScript compilation failed"; exit 1 }
Write-Host "  Done." -ForegroundColor Green

# Step 2: Electron rebuild
Write-Host "`n[2/4] Rebuilding native modules..." -ForegroundColor Yellow
npx electron-rebuild
if ($LASTEXITCODE -ne 0) { Write-Error "Electron rebuild failed"; exit 1 }
Write-Host "  Done." -ForegroundColor Green

# Step 3: Build installer
Write-Host "`n[3/4] Building Windows installer..." -ForegroundColor Yellow
npx electron-builder --win nsis
if ($LASTEXITCODE -ne 0) { Write-Error "Build failed"; exit 1 }
Write-Host "  Done." -ForegroundColor Green

# Step 4: Show output
$installer = Get-ChildItem -Path "dist" -Filter "*.exe" -Recurse -File | Select-Object -First 1
if ($installer) {
    $sizeMB = [math]::Round($installer.Length / 1MB, 1)
    Write-Host "`n[4/4] Installer ready!" -ForegroundColor Green
    Write-Host "  Path: $($installer.FullName)" -ForegroundColor Cyan
    Write-Host "  Size: ${sizeMB} MB" -ForegroundColor Cyan
} else {
    Write-Host "`n[4/4] Build completed but no installer found in dist/" -ForegroundColor Yellow
}
