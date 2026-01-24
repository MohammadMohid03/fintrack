import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';
import { auth, getUserCollectionRef } from './firebase';
import { getCryptoQuotes } from './coingecko';
import { fetchMultipleStockQuotes } from './stockApi';
import { sendLocalNotification } from './notifications';
import { getDocs } from 'firebase/firestore';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

const TASK_NAME = 'fintrack-price-check';

export const registerBackgroundPriceTask = async () => {
  try {
    // Skip when running in Expo Go or on web, where native modules aren't available
    if (Constants.appOwnership === 'expo' || Platform.OS === 'web') {
      return;
    }
    const isDefined = await TaskManager.isTaskRegisteredAsync(TASK_NAME);
    if (!isDefined) {
      await BackgroundFetch.registerTaskAsync(TASK_NAME, {
        minimumInterval: 15 * 60, // 15 minutes
        stopOnTerminate: false,
        startOnBoot: true,
      });
    }
  } catch (e) {
    console.warn('Failed to register background task', e);
  }
};

// Only define the task in native runtimes (dev client or standalone), not in Expo Go or web
if (Constants.appOwnership !== 'expo' && Platform.OS !== 'web') {
TaskManager.defineTask(TASK_NAME, async () => {
  try {
    if (!auth.currentUser) {
      return BackgroundFetch.BackgroundFetchResult.NoData;
    }

    // Load user portfolio
    const portfolioRef = getUserCollectionRef(auth.currentUser.uid, 'portfolio');
    const snapshot = await getDocs(portfolioRef);
    const assets = snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));

    const crypto = assets.filter((a) => a.type === 'crypto');
    const stocks = assets.filter((a) => a.type === 'stock');

    const [cryptoQuotes, stockQuotes] = await Promise.all([
      getCryptoQuotes(crypto.map((a) => a.apiId || a.symbol)),
      fetchMultipleStockQuotes(stocks.map((a) => a.symbol)),
    ]);

    // Detect >10% moves since buy price
    const movers: string[] = [];
    assets.forEach((asset) => {
      const buy = Number(asset.buyPrice || 0);
      const qty = Number(asset.quantity || 0);
      if (!buy || !qty) return;
      let current = buy;
      if (asset.type === 'crypto') {
        const quote = cryptoQuotes[(asset.apiId || asset.symbol).toLowerCase()];
        current = quote?.price ?? buy;
      } else {
        const quote = stockQuotes[asset.symbol?.toUpperCase()];
        current = quote?.price ?? buy;
      }
      const changePct = buy > 0 ? ((current - buy) / buy) * 100 : 0;
      if (Math.abs(changePct) >= 10) {
        movers.push(`${asset.symbol.toUpperCase()} ${changePct >= 0 ? '↑' : '↓'} ${changePct.toFixed(1)}%`);
      }
    });

    if (movers.length) {
      await sendLocalNotification('Significant price moves', movers.slice(0, 5).join(' • '), 'price_alert');
    }

    // Daily summary at roughly first run of the day handled elsewhere (scheduled),
    // this background task focuses on price moves.

    return BackgroundFetch.BackgroundFetchResult.NewData;
  } catch (e) {
    console.warn('Background task failed', e);
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});
}

export const scheduleDailySummary = async () => {
  // Schedule a repeating local notification at 9:00 AM local time daily
  try {
    // Avoid duplicate schedules if one already exists
    const existing = await Notifications.getAllScheduledNotificationsAsync();
    const alreadyScheduled = existing.some((n) => n.content?.title === 'Daily summary ready');
    if (!alreadyScheduled) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Daily summary ready',
          body: 'Open the app to view your portfolio summary.',
        },
        trigger: { hour: 9, minute: 0, repeats: true } as any,
      });
    }
  } catch (e) {
    console.warn('Failed to schedule daily summary', e);
  }
};
