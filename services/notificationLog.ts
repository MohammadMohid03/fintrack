import AsyncStorage from '@react-native-async-storage/async-storage';

export type NotificationLogType = 'price_alert' | 'daily_summary' | 'system' | 'test';

export interface NotificationLogEntry {
  id: string; // timestamp-id
  type: NotificationLogType;
  title: string;
  body: string;
  createdAt: string; // ISO
  meta?: Record<string, any>;
}

const STORAGE_KEY = 'fintrack-notification-logs';
const MAX_LOGS = 200;

export const logNotificationLocal = async (entry: Omit<NotificationLogEntry, 'id' | 'createdAt'> & { createdAt?: string }) => {
  try {
    const now = new Date().toISOString();
    const id = `${Date.now()}`;
    const full: NotificationLogEntry = { id, createdAt: entry.createdAt ?? now, ...entry } as NotificationLogEntry;
    const existing = await AsyncStorage.getItem(STORAGE_KEY);
    const arr: NotificationLogEntry[] = existing ? JSON.parse(existing) : [];
    const next = [full, ...arr].slice(0, MAX_LOGS);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return full;
  } catch (e) {
    console.warn('Failed to log notification locally', e);
  }
};

export const getNotificationLogs = async (): Promise<NotificationLogEntry[]> => {
  try {
    const existing = await AsyncStorage.getItem(STORAGE_KEY);
    return existing ? JSON.parse(existing) : [];
  } catch (e) {
    console.warn('Failed to load notification logs', e);
    return [];
  }
};

export const clearNotificationLogs = async () => {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    console.warn('Failed to clear notification logs', e);
  }
};
