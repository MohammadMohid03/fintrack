# 🚀 GitHub Setup & Automated APK Build Guide

## Step 1: Create GitHub Repository

1. Go to https://github.com/new
2. Repository name: `FinTrack`
3. Description: `Modern React Native portfolio tracker for crypto & stocks`
4. Visibility: **Public** or **Private** (your choice)
5. ✅ Do NOT initialize with README (we already have one)
6. Click **Create repository**

## Step 2: Get Your Expo Token

1. Go to https://expo.dev/
2. Login with your account
3. Go to https://expo.dev/accounts/[your-username]/settings/access-tokens
4. Click **Create Token**
5. Name it: `GitHub Actions`
6. Copy the token (you'll need it in Step 4)

## Step 3: Upload Project to GitHub

Open PowerShell in your project folder and run:

```powershell
# Initialize git (if not already done)
git init

# Add all files
git add .

# Create first commit
git commit -m "Initial commit: FinTrack app with automated APK builds"

# Add your GitHub repository as remote
git remote add origin https://github.com/YOUR_USERNAME/FinTrack.git

# Push to GitHub
git branch -M main
git push -u origin main
```

**Replace `YOUR_USERNAME` with your GitHub username!**

## Step 4: Add Expo Token to GitHub Secrets

1. Go to your repository on GitHub
2. Click **Settings** (top right)
3. In left sidebar, click **Secrets and variables** → **Actions**
4. Click **New repository secret**
5. Name: `EXPO_TOKEN`
6. Value: Paste the token you copied in Step 2
7. Click **Add secret**

## Step 5: Trigger First Build

### Option A: Automatic (on push)
```powershell
# Make any change and push
git add .
git commit -m "Trigger first APK build"
git push
```

### Option B: Manual Trigger
1. Go to your repo on GitHub
2. Click **Actions** tab
3. Click **Build Android APK** workflow
4. Click **Run workflow** dropdown
5. Click green **Run workflow** button

## Step 6: Download Your APK

### Method 1: From Releases
1. Go to your repo on GitHub
2. Click **Releases** (right sidebar)
3. Click on the latest release
4. Download `FinTrack-*.apk`

### Method 2: From Actions Artifacts
1. Go to **Actions** tab
2. Click on the completed workflow run
3. Scroll down to **Artifacts**
4. Download **FinTrack-APK**

## 🎉 Done!

Now every time you push changes to `main` branch:
- ✅ GitHub Actions automatically builds APK
- ✅ APK is uploaded as artifact
- ✅ New release is created with download link

## 📱 Installing APK on Android

1. Download APK file
2. Enable "Install from unknown sources" in Android settings
3. Open APK file to install
4. Enjoy FinTrack! 🎊

## 🔧 Troubleshooting

**Build fails?**
- Check if EXPO_TOKEN is correctly set
- Make sure your Expo account has access to the project
- Check workflow logs in Actions tab

**Need help?**
- Check EAS build docs: https://docs.expo.dev/build/introduction/
- Review GitHub Actions logs for detailed errors

---

## 📝 Future Pushes

Just commit and push normally:
```powershell
git add .
git commit -m "Your changes description"
git push
```

APK will automatically build! 🚀
