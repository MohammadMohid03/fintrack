import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, TouchableOpacity, Alert } from 'react-native';
import { useStore } from '../../store/useStore';
import { getTheme } from '../../theme/theme';
import { NotificationLogEntry, getNotificationLogs, clearNotificationLogs } from '../../services/notificationLog';

const NotificationsScreen = () => {
  const theme = useStore((s) => s.theme);
  const colors = getTheme(theme);
  const [logs, setLogs] = useState<NotificationLogEntry[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    const data = await getNotificationLogs();
    setLogs(data);
    setRefreshing(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleClear = useCallback(() => {
    Alert.alert('Clear Notification History', 'This will remove all logged notifications on this device.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: async () => { await clearNotificationLogs(); await load(); } },
    ]);
  }, [load]);

  const renderItem = ({ item }: { item: NotificationLogEntry }) => (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }] }>
      <View style={styles.row}>
        <Text style={[styles.type, { color: 'gray' }]}>{item.type.replace('_', ' ').toUpperCase()}</Text>
        <Text style={[styles.date, { color: 'gray' }]}>{new Date(item.createdAt).toLocaleString()}</Text>
      </View>
      <Text style={[styles.title, { color: colors.text }]}>{item.title}</Text>
      <Text style={[styles.body, { color: colors.text }]}>{item.body}</Text>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Notification History</Text>
        <TouchableOpacity onPress={handleClear}>
          <Text style={{ color: colors.error }}>Clear</Text>
        </TouchableOpacity>
      </View>
      <FlatList
        data={logs}
        keyExtractor={(i) => i.id}
        renderItem={renderItem}
        ListEmptyComponent={<Text style={[styles.empty, { color: colors.text }]}>No notifications yet.</Text>}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  headerTitle: { fontSize: 20, fontWeight: '700' },
  card: { borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  type: { fontSize: 10 },
  date: { fontSize: 10 },
  title: { fontSize: 16, fontWeight: '600', marginBottom: 4 },
  body: { fontSize: 14 },
  empty: { textAlign: 'center', marginTop: 40 },
});

export default NotificationsScreen;
