# FinTrack - Initial GitHub Setup Script
# Run this ONCE to set up your repository

Write-Host "FinTrack - GitHub Setup" -ForegroundColor Cyan
Write-Host "=======================" -ForegroundColor Cyan
Write-Host ""

# Get username
$username = Read-Host "Enter your GitHub username"
Write-Host ""

# Initialize git if needed
if (!(Test-Path .git)) {
    Write-Host "[*] Initializing Git repository..." -ForegroundColor Yellow
    git init
}

# Check if remote exists
$remoteExists = git remote get-url origin 2>$null
if (!$remoteExists) {
    Write-Host "[*] Adding GitHub remote..." -ForegroundColor Yellow
    git remote add origin "https://github.com/$username/FinTrack.git"
} else {
    Write-Host "[OK] Remote already configured" -ForegroundColor Green
}

Write-Host ""
Write-Host "[*] Creating first commit..." -ForegroundColor Yellow
git add .
git commit -m "Initial commit: FinTrack app with automated APK builds"

Write-Host ""
Write-Host "[*] Pushing to GitHub..." -ForegroundColor Yellow
git branch -M main
git push -u origin main

Write-Host ""
Write-Host "[SUCCESS] Setup Complete!" -ForegroundColor Green
Write-Host ""
Write-Host "Next Steps:" -ForegroundColor Cyan
Write-Host "1. Go to https://expo.dev/accounts/$username/settings/access-tokens" -ForegroundColor White
Write-Host "2. Create a new token named GitHub Actions" -ForegroundColor White
Write-Host "3. Go to https://github.com/$username/FinTrack/settings/secrets/actions" -ForegroundColor White
Write-Host "4. Add secret: EXPO_TOKEN with your token value" -ForegroundColor White
Write-Host "5. Go to Actions tab and run Build Android APK workflow" -ForegroundColor White
Write-Host ""
Write-Host "Read GITHUB_SETUP.md for detailed instructions" -ForegroundColor Yellow
Write-Host ""
