# Quick Git Push Script for FinTrack
# Usage: .\push.ps1 "Your commit message"

param(
    [Parameter(Mandatory=$true)]
    [string]$message
)

Write-Host "FinTrack - Quick Push to GitHub" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "[*] Adding all changes..." -ForegroundColor Yellow
git add .

Write-Host "[*] Creating commit..." -ForegroundColor Yellow
git commit -m "$message"

Write-Host "[*] Pushing to GitHub..." -ForegroundColor Yellow
git push

Write-Host ""
Write-Host "[SUCCESS] Done! APK build will start automatically." -ForegroundColor Green
Write-Host "Check progress in your GitHub Actions tab" -ForegroundColor Cyan
Write-Host ""
