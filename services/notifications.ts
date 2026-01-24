import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { logNotificationLocal } from './notificationLog';
import { auth, db } from './firebase';
import { doc, setDoc } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export const registerForPushNotificationsAsync = async (): Promise<string | null> => {
  try {
    const projectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID;

    if (Constants.appOwnership === 'expo') {
      console.warn('Push notifications require a development build or standalone app (Expo Go not supported).');
      return null;
    }

    if (!projectId) {
      console.warn('Missing EXPO_PUBLIC_EAS_PROJECT_ID; skipping push notification registration.');
      return null;
    }

    if (!Device.isDevice) {
      console.warn('Push notifications require a physical device.');
      return null;
    }

    const existingStatus = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus.status;

    if (existingStatus.status !== 'granted') {
      const request = await Notifications.requestPermissionsAsync();
      finalStatus = request.status;
    }

    if (finalStatus !== 'granted') {
      console.warn('Notification permissions not granted.');
      return null;
    }
    const token = await Notifications.getExpoPushTokenAsync({ projectId });

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });
    }

    const tokenStr = token.data;
    try {
      // Persist token for the signed-in user, so Cloud Function can use it
      if (auth.currentUser) {
        const userRef = doc(db, 'users', auth.currentUser.uid);
        await setDoc(userRef, { expoPushToken: tokenStr }, { merge: true });
      }
      // Also store locally for testing with external relay
      await AsyncStorage.setItem('expoPushToken', tokenStr);
    } catch (e) {
      console.warn('Failed to save expo push token to Firestore', e);
    }
    return tokenStr;
  } catch (error) {
    console.error('Failed to register for push notifications:', error);
    return null;
  }
};

export const sendPriceAlertNotification = async (
  title: string,
  body: string
) => {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
      },
      trigger: null,
    });
    await logNotificationLocal({ type: 'price_alert', title, body });
  } catch (error) {
    console.error('Failed to schedule notification:', error);
  }
};

export const sendLocalNotification = async (title: string, body: string, type: 'system' | 'test' | 'daily_summary' | 'price_alert' = 'system') => {
  try {
    await Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: null });
    await logNotificationLocal({ type, title, body });
  } catch (e) {
    console.error('Failed to send local notification', e);
  }
};
