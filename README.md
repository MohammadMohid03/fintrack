# 📱 FinTrack - Portfolio Tracker App

A modern React Native mobile application for tracking cryptocurrency and stock portfolios with real-time price updates, AI-powered insights, and smart price alerts.

## ✨ Features

- 📊 **Portfolio Management** - Track crypto & stock holdings
- 💹 **Real-time Price Updates** - Live market data via CoinGecko & Finnhub APIs
- 🤖 **AI Assistant** - Powered by Google Gemini for portfolio insights
- 🔔 **Price Alerts** - Get notified when assets reach target prices
- 📈 **Charts & Analytics** - Visualize portfolio performance
- 🌓 **Dark/Light Mode** - Beautiful UI with proper contrast
- 🔥 **Firebase Integration** - Authentication & cloud storage
- 📱 **Push Notifications** - Real-time alerts via Expo

## 🚀 Tech Stack

- **Framework:** React Native (Expo)
- **Language:** TypeScript
- **State Management:** Zustand
- **Navigation:** React Navigation
- **Backend:** Firebase (Auth & Firestore)
- **AI:** Google Gemini API
- **APIs:** CoinGecko, Finnhub Stock API
- **Charts:** React Native Chart Kit
- **Notifications:** Expo Notifications + Cloudflare Worker

## 📦 Installation

```bash
# Install dependencies
npm install

# Start development server
npm start

# Run on Android
npm run android

# Run on iOS
npm run ios
```

## 🔧 Environment Variables

Create a `.env` file in the root directory:

```env
EXPO_PUBLIC_EAS_PROJECT_ID=your-project-id
EXPO_PUBLIC_GEMINI_API_KEY=your-gemini-api-key
EXPO_PUBLIC_FINNHUB_API_KEY=your-finnhub-api-key
EXPO_PUBLIC_COINGECKO_API_KEY=your-coingecko-api-key
EXPO_PUBLIC_PUSH_RELAY_URL=your-cloudflare-worker-url
EXPO_PUBLIC_PUSH_RELAY_API_KEY=your-api-key
```

## 🏗️ Building APK

APK builds are automatically generated via GitHub Actions on every push to main/master branch.

Manual build:
```bash
eas build --platform android --profile preview
```

## 📱 Download

Check the [Releases](../../releases) section for the latest APK download.

## 🎨 Screenshots

_Add your app screenshots here_

## 📄 License

This project is licensed under the 0BSD License.

## 👨‍💻 Author

**Mohid Asmat**

---

Built with ❤️ using React Native & Expo
