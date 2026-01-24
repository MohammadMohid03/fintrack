import { create } from 'zustand';
import { Asset, Transaction, PriceAlert } from '../types';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { persist, createJSONStorage } from 'zustand/middleware';

interface AppState {
  theme: 'dark' | 'light';
  portfolio: Asset[];
  transactions: Transaction[];
  alerts: PriceAlert[];
  toggleTheme: () => void;
  setPortfolio: (portfolio: Asset[]) => void;
  addAsset: (asset: Asset) => void;
  setTransactions: (transactions: Transaction[]) => void;
  setAlerts: (alerts: PriceAlert[]) => void;
  upsertAlert: (alert: PriceAlert) => void;
  removeAlert: (id: string) => void;
  // Add other actions for transactions and alerts
}

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'dark',
      portfolio: [],
      transactions: [],
      alerts: [],
      toggleTheme: () =>
        set((state) => ({ theme: state.theme === 'dark' ? 'light' : 'dark' })),
      setPortfolio: (portfolio) => set({ portfolio }),
      addAsset: (asset) => set((state) => ({ portfolio: [...state.portfolio, asset] })),
      setTransactions: (transactions) => set({ transactions }),
      setAlerts: (alerts) => set({ alerts }),
      upsertAlert: (alert) =>
        set((state) => {
          const existingIndex = state.alerts.findIndex((item) => item.id === alert.id);
          if (existingIndex >= 0) {
            const updated = [...state.alerts];
            updated[existingIndex] = alert;
            return { alerts: updated };
          }
          return { alerts: [...state.alerts, alert] };
        }),
      removeAlert: (id) =>
        set((state) => ({ alerts: state.alerts.filter((alert) => alert.id !== id) })),
    }),
    {
      name: 'fintrack-storage', // key in AsyncStorage
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);