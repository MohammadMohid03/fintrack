import React from 'react';
import { View, Text, StyleSheet, Switch, TouchableOpacity } from 'react-native';
import { signOut } from 'firebase/auth';
import { auth } from '../../services/firebase';
import { useStore } from '../../store/useStore';
import { getTheme } from '../../theme/theme';
import { useNavigation } from '@react-navigation/native';

const SettingsScreen = () => {
  const { theme, toggleTheme } = useStore();
  const colors = getTheme(theme);
  const isDarkMode = theme === 'dark';
  const navigation = useNavigation<any>();

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Logout failed', error);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}> 
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Appearance</Text>
        <View style={styles.row}>
          <View style={styles.labelContainer}>
            <Text style={[styles.label, { color: colors.text }]}>Dark Mode</Text>
            <Text style={[styles.sublabel, { color: colors.textSecondary }]}>
              {isDarkMode ? 'Enabled' : 'Disabled'}
            </Text>
          </View>
          <Switch
            trackColor={{ false: colors.border, true: colors.primaryLight }}
            thumbColor={isDarkMode ? colors.primary : '#f4f3f4'}
            onValueChange={toggleTheme}
            value={isDarkMode}
          />
        </View>
      </View>

      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>History</Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('History')}
          style={[styles.linkRow, { borderColor: colors.border }]}
        >
          <View style={styles.iconContainer}>
            <Text style={styles.icon}>📊</Text>
            <Text style={[styles.linkText, { color: colors.text }]}>Transaction History</Text>
          </View>
          <Text style={{ color: colors.textTertiary }}>›</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => navigation.navigate('Notifications')}
          style={[styles.linkRow, { borderColor: colors.border, borderTopWidth: 1, marginTop: 8, paddingTop: 12 }]}
        >
          <View style={styles.iconContainer}>
            <Text style={styles.icon}>🔔</Text>
            <Text style={[styles.linkText, { color: colors.text }]}>Notification History</Text>
          </View>
          <Text style={{ color: colors.textTertiary }}>›</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={[styles.logoutButton, { backgroundColor: colors.errorLight, borderColor: colors.error }]}
        onPress={handleLogout}
      >
        <Text style={[styles.logoutText, { color: colors.error }]}>Logout</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  section: {
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    opacity: 0.7,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  labelContainer: {
    flex: 1,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  sublabel: {
    fontSize: 13,
  },
  linkRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: 0,
  },
  iconContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  icon: {
    fontSize: 20,
  },
  linkText: {
    fontSize: 16,
    fontWeight: '500',
  },
  logoutButton: {
    marginTop: 24,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '700',
  },
});

export default SettingsScreen;