import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import PortfolioScreen from '../screens/Main/PortfolioScreen';
import MarketScreen from '../screens/Main/MarketScreen';
import AlertsScreen from '../screens/Main/AlertsScreen';
import AIAssistantScreen from '../screens/Main/AIAssistantScreen';
// CORRECT - This is the right way for Expo projects
import Ionicons from '@expo/vector-icons/Ionicons';
import { useStore } from '../store/useStore';
import { getTheme } from '../theme/theme';
import { TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';

const Tab = createBottomTabNavigator();

const MainTabNavigator = () => {
  const theme = useStore((state) => state.theme);
  const colors = getTheme(theme);

  const SettingsHeaderButton = () => {
    const navigation = useNavigation<any>();
    return (
      <TouchableOpacity onPress={() => navigation.navigate('Settings')} style={{ paddingHorizontal: 12 }}>
        <Ionicons name="settings-outline" size={22} color={colors.text} />
      </TouchableOpacity>
    );
  };

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'ellipse';
          if (route.name === 'Portfolio') {
            iconName = focused ? 'pie-chart' : 'pie-chart-outline';
          } else if (route.name === 'Market') {
            iconName = focused ? 'stats-chart' : 'stats-chart-outline';
          } else if (route.name === 'AI Assistant') {
            iconName = focused ? 'sparkles' : 'sparkles-outline';
          } else if (route.name === 'Notifications') {
            iconName = focused ? 'notifications' : 'notifications-outline';
          } else if (route.name === 'Alerts') {
            iconName = focused ? 'notifications' : 'notifications-outline';
          } else if (route.name === 'History') {
            iconName = focused ? 'time' : 'time-outline';
          } else if (route.name === 'Settings') {
            iconName = focused ? 'settings' : 'settings-outline';
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textTertiary,
        tabBarStyle: { 
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          paddingTop: 8,
          paddingBottom: 8,
          height: 60,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: -4,
        },
        headerStyle: { 
          backgroundColor: colors.card,
          elevation: 0,
          shadowOpacity: 0,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        },
        headerTitleStyle: { 
          color: colors.text,
          fontSize: 20,
          fontWeight: '700',
        },
      })}
    >
      <Tab.Screen 
        name="Portfolio" 
        component={PortfolioScreen} 
        options={{ 
          headerRight: () => <SettingsHeaderButton />,
          tabBarLabel: 'Portfolio',
        }} 
      />
      <Tab.Screen 
        name="Market" 
        component={MarketScreen}
        options={{ 
          tabBarLabel: 'Market',
        }} 
      />
      <Tab.Screen 
        name="AI Assistant" 
        component={AIAssistantScreen}
        options={{ 
          tabBarLabel: 'AI',
        }} 
      />
      <Tab.Screen 
        name="Alerts" 
        component={AlertsScreen}
        options={{ 
          tabBarLabel: 'Alerts',
        }} 
      />
    </Tab.Navigator>
  );
};

export default MainTabNavigator;