import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import MainTabNavigator from './MainTabNavigator';
import AddAssetScreen from '../screens/Main/AddAssetScreen';
import SettingsScreen from '../screens/Main/SettingsScreen';
import TransactionHistoryScreen from '../screens/Main/TransactionHistoryScreen';
import NotificationsScreen from '../screens/Main/NotificationsScreen';
import { useStore } from '../store/useStore';
import { getTheme } from '../theme/theme';
 import { MainStackParamList } from '../types';

const Stack = createNativeStackNavigator<MainStackParamList>();

const MainStackNavigator = () => {
  const theme = useStore((state) => state.theme);
  const colors = getTheme(theme);

  return (
    <Stack.Navigator>
      <Stack.Screen 
        name="MainTabs" 
        component={MainTabNavigator} 
        options={{ headerShown: false }} 
      />
      <Stack.Screen 
        name="AddAsset" 
        component={AddAssetScreen} 
        options={{
          title: 'Add Asset',
          headerStyle: { backgroundColor: colors.card },
          headerTintColor: colors.text,
          presentation: 'modal', // This makes it slide up from the bottom
        }}
      />
      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          title: 'Settings',
          headerStyle: { backgroundColor: colors.card },
          headerTintColor: colors.text,
        }}
      />
      <Stack.Screen
        name="History"
        component={TransactionHistoryScreen}
        options={{
          title: 'Transaction History',
          headerStyle: { backgroundColor: colors.card },
          headerTintColor: colors.text,
        }}
      />
      <Stack.Screen
        name="Notifications"
        component={NotificationsScreen}
        options={{
          title: 'Notification History',
          headerStyle: { backgroundColor: colors.card },
          headerTintColor: colors.text,
        }}
      />
    </Stack.Navigator>
  );
};

export default MainStackNavigator;