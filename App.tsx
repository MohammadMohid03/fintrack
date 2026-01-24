import React, { useEffect } from 'react';
import AppNavigator from './navigation/AppNavigator';
import { StatusBar } from 'expo-status-bar';
import { useStore } from './store/useStore';
import { registerBackgroundPriceTask, scheduleDailySummary } from './services/backgroundTasks';

export default function App() {
  const theme = useStore((state) => state.theme);

  useEffect(() => {
    // Fire and forget registration; errors are logged inside helpers
    registerBackgroundPriceTask();
    scheduleDailySummary();
  }, []);

  return (
    <>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <AppNavigator />
    </>
  );
}