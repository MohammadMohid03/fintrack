import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
	View,
	Text,
	StyleSheet,
	TextInput,
	Button,
	FlatList,
	TouchableOpacity,
	Alert,
	ActivityIndicator,
} from 'react-native';
import { onSnapshot, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { auth, getUserCollectionRef } from '../../services/firebase';
import { useStore } from '../../store/useStore';
import { getTheme } from '../../theme/theme';
import { PriceAlert } from '../../types';
import { registerForPushNotificationsAsync, sendPriceAlertNotification } from '../../services/notifications';
import { getCryptoQuote } from '../../services/coingecko';
import { fetchStockQuote, searchStocks } from '../../services/stockApi';
import { searchCryptos } from '../../services/coingecko';

type AlertCondition = 'above' | 'below';

interface FirestorePriceAlert extends PriceAlert {
	targetPrice: number;
	pushToken?: string | null;
}

type FirestorePriceAlertDocument = Omit<FirestorePriceAlert, 'id'>;

const initialFormState = {
	symbol: '',
	targetPrice: '',
	condition: 'above' as AlertCondition,
	assetType: 'crypto' as 'crypto' | 'stock',
};

const AlertsScreen = () => {
	const theme = useStore((state) => state.theme);
	const colors = getTheme(theme);
	const [alerts, setAlerts] = useState<FirestorePriceAlert[]>([]);
	const [loading, setLoading] = useState(true);
	const [submitting, setSubmitting] = useState(false);
	const [checkingAlerts, setCheckingAlerts] = useState(false);
	const [pushToken, setPushToken] = useState<string | null>(null);
	const [form, setForm] = useState(initialFormState);

	useEffect(() => {
		registerForPushNotificationsAsync().then((token) => {
			setPushToken(token);
		});
	}, []);

	useEffect(() => {
		if (!auth.currentUser) {
			return;
		}

		const alertsRef = getUserCollectionRef(auth.currentUser.uid, 'alerts');
				const unsubscribe = onSnapshot(alertsRef, (snapshot) => {
					const nextAlerts = snapshot.docs.map((snapshotDoc) => ({
						id: snapshotDoc.id,
						...(snapshotDoc.data() as FirestorePriceAlertDocument),
					}));
			setAlerts(nextAlerts);
			setLoading(false);
		});

		return () => unsubscribe();
	}, []);

	const resolveCryptoId = useCallback(async (symbol: string) => {
		const trimmed = symbol.trim().toLowerCase();
		if (!trimmed) {
			return null;
		}
		const results = await searchCryptos(trimmed);
		const exactMatch = results.find(
			(coin: any) => coin.symbol?.toLowerCase() === trimmed || coin.id?.toLowerCase() === trimmed
		);
		return (exactMatch?.id ?? results[0]?.id ?? trimmed).toLowerCase();
	}, []);

	const resolveStockSymbol = useCallback(async (symbol: string) => {
		const trimmed = symbol.trim().toUpperCase();
		if (!trimmed) {
			return null;
		}
		if (trimmed.length <= 5) {
			return trimmed;
		}
		const results = await searchStocks(trimmed);
		const exactMatch = results.find((stock: any) => stock.symbol?.toUpperCase() === trimmed);
		return (exactMatch?.symbol ?? trimmed).toUpperCase();
	}, []);

	const handleCreateAlert = useCallback(async () => {
		if (!auth.currentUser) {
			Alert.alert('Authentication Required', 'Please sign in to manage alerts.');
			return;
		}

		const numericTarget = Number(form.targetPrice);
		if (!form.symbol.trim() || Number.isNaN(numericTarget) || numericTarget <= 0) {
			Alert.alert('Invalid Input', 'Enter a valid symbol and positive target price.');
			return;
		}

		setSubmitting(true);

		try {
			const alertsRef = getUserCollectionRef(auth.currentUser.uid, 'alerts');
			let assetId: string | null = null;

			if (form.assetType === 'crypto') {
				assetId = await resolveCryptoId(form.symbol);
			} else {
				assetId = await resolveStockSymbol(form.symbol);
			}

			if (!assetId) {
				throw new Error('Unable to resolve the provided symbol.');
			}

			await addDoc(alertsRef, {
				assetId,
				assetType: form.assetType,
				symbol: form.symbol.trim().toUpperCase(),
				targetPrice: numericTarget,
				condition: form.condition,
				isActive: true,
				createdAt: new Date().toISOString(),
				triggeredAt: null,
				pushToken,
			});

			setForm(initialFormState);
			Alert.alert('Success', 'Price alert has been created.');
		} catch (error: any) {
			Alert.alert('Could not create alert', error.message ?? 'Please try again.');
		} finally {
			setSubmitting(false);
		}
	}, [form, pushToken, resolveCryptoId, resolveStockSymbol]);

	const evaluateAlerts = useCallback(
		async (activeAlerts: FirestorePriceAlert[]) => {
			if (!auth.currentUser || !activeAlerts.length) {
				return;
			}

			setCheckingAlerts(true);

			try {
				const alertsRef = getUserCollectionRef(auth.currentUser.uid, 'alerts');

				for (const alertItem of activeAlerts) {
					try {
						let currentPrice: number | null = null;

						if (alertItem.assetType === 'crypto') {
							const quote = await getCryptoQuote(alertItem.assetId);
							currentPrice = quote?.price ?? null;
						} else {
							const quote = await fetchStockQuote(alertItem.symbol);
							currentPrice = quote?.price ?? null;
						}

						if (currentPrice === null) {
							continue;
						}

						const target = Number(alertItem.targetPrice);
						const hasTriggered =
							alertItem.condition === 'above'
								? currentPrice >= target
								: currentPrice <= target;

						if (!hasTriggered) {
							continue;
						}

						await sendPriceAlertNotification(
							`Price alert • ${alertItem.symbol}`,
							`Target ${alertItem.condition} ${target} hit at ${currentPrice.toFixed(2)}`
						);

						const alertDoc = doc(alertsRef, alertItem.id);
						await updateDoc(alertDoc, {
							isActive: false,
							triggeredAt: new Date().toISOString(),
							lastPrice: currentPrice,
						});
					} catch (error) {
						console.warn('Failed to evaluate alert', alertItem.symbol, error);
					}
				}
			} finally {
				setCheckingAlerts(false);
			}
		},
		[]
	);

	useEffect(() => {
		const activeAlerts = alerts.filter((alert) => alert.isActive);
		if (activeAlerts.length) {
			evaluateAlerts(activeAlerts);
		}
	}, [alerts, evaluateAlerts]);

	const handleToggleAlert = useCallback(
		async (alertItem: FirestorePriceAlert) => {
			if (!auth.currentUser) {
				return;
			}
			const alertsRef = getUserCollectionRef(auth.currentUser.uid, 'alerts');
			await updateDoc(doc(alertsRef, alertItem.id), {
				isActive: !alertItem.isActive,
			});
		},
		[]
	);

	const handleDeleteAlert = useCallback(async (alertItem: FirestorePriceAlert) => {
		if (!auth.currentUser) {
			return;
		}
		const alertsRef = getUserCollectionRef(auth.currentUser.uid, 'alerts');
		await deleteDoc(doc(alertsRef, alertItem.id));
	}, []);

	const sortedAlerts = useMemo(
		() =>
			[...alerts].sort((a, b) =>
				(b.createdAt ?? '').localeCompare(a.createdAt ?? '', undefined, { sensitivity: 'base' })
			),
		[alerts]
	);

	const renderAlertItem = ({ item }: { item: FirestorePriceAlert }) => (
		<View style={[styles.alertCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
			<View style={styles.alertHeader}>
				<Text style={[styles.alertSymbol, { color: colors.text }]}>{item.symbol}</Text>
				<Text style={[styles.alertType, { color: colors.text }]}>{item.assetType.toUpperCase()}</Text>
			</View>
			<Text style={[styles.alertSubtitle, { color: colors.text }]}>Target {item.condition} ${item.targetPrice}</Text>
			<Text style={styles.alertStatus}>
				{item.isActive ? 'Active' : `Triggered ${item.triggeredAt ? new Date(item.triggeredAt).toLocaleString() : ''}`}
			</Text>
			<View style={styles.alertActions}>
				<Button
					title={item.isActive ? 'Pause' : 'Activate'}
					onPress={() => handleToggleAlert(item)}
					color={item.isActive ? colors.error : colors.accent}
				/>
				<TouchableOpacity onPress={() => handleDeleteAlert(item)} style={styles.deleteButton}>
					<Text style={{ color: colors.error }}>Delete</Text>
				</TouchableOpacity>
			</View>
		</View>
	);

	return (
		<View style={[styles.container, { backgroundColor: colors.background }]}>
			<Text style={[styles.title, { color: colors.text }]}>Price Alerts</Text>

			{pushToken && (
				<View style={[styles.tokenCard, { backgroundColor: colors.card, borderColor: colors.primary }]}>
					<Text style={[styles.tokenLabel, { color: colors.text }]}>✅ Push Notifications Enabled</Text>
					<Text style={[styles.tokenSubtext, { color: colors.textSecondary }]}>
						You'll receive alerts when your price targets are reached
					</Text>
				</View>
			)}

			<View style={[styles.form, { backgroundColor: colors.card, borderColor: colors.border }]}>
				<Text style={[styles.formLabel, { color: colors.text }]}>Symbol</Text>
				<TextInput
					style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
					placeholder={form.assetType === 'crypto' ? 'e.g. BTC' : 'e.g. TSLA'}
					placeholderTextColor="gray"
					autoCapitalize="characters"
					value={form.symbol}
					onChangeText={(value) => setForm((prev) => ({ ...prev, symbol: value }))}
				/>

				<Text style={[styles.formLabel, { color: colors.text }]}>Target Price (USD)</Text>
				<TextInput
					style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
					placeholder="Enter target price"
					placeholderTextColor="gray"
					keyboardType="numeric"
					value={form.targetPrice}
					onChangeText={(value) => setForm((prev) => ({ ...prev, targetPrice: value }))}
				/>

				<View style={styles.row}>
					<View style={styles.rowItem}>
						<Text style={[styles.formLabel, { color: colors.text }]}>Condition</Text>
						<View style={styles.optionGroup}>
							{(['above', 'below'] as AlertCondition[]).map((option) => (
								<TouchableOpacity
									key={option}
									style={[
										styles.optionButton,
														{ borderColor: colors.border },
										form.condition === option && { backgroundColor: colors.primary },
									]}
									onPress={() => setForm((prev) => ({ ...prev, condition: option }))}
								>
									<Text
										style={{
											color: form.condition === option ? '#fff' : colors.text,
										}}
									>
										{option.toUpperCase()}
									</Text>
								</TouchableOpacity>
							))}
						</View>
					</View>
					<View style={styles.rowItem}>
						<Text style={[styles.formLabel, { color: colors.text }]}>Asset Type</Text>
						<View style={styles.optionGroup}>
							{(['crypto', 'stock'] as const).map((option) => (
								<TouchableOpacity
									key={option}
									style={[
										styles.optionButton,
														{ borderColor: colors.border },
										form.assetType === option && { backgroundColor: colors.primary },
									]}
									onPress={() => setForm((prev) => ({ ...prev, assetType: option }))}
								>
									<Text
										style={{
											color: form.assetType === option ? '#fff' : colors.text,
										}}
									>
										{option.toUpperCase()}
									</Text>
								</TouchableOpacity>
							))}
						</View>
					</View>
				</View>

				<Button title="Create Alert" onPress={handleCreateAlert} disabled={submitting} />
			</View>

			{loading ? (
				<ActivityIndicator style={{ marginTop: 32 }} color={colors.primary} />
			) : (
				<FlatList
					data={sortedAlerts}
					keyExtractor={(item) => item.id}
					renderItem={renderAlertItem}
					ListEmptyComponent={
						<Text style={[styles.emptyState, { color: colors.text }]}>No alerts created yet.</Text>
					}
					refreshing={checkingAlerts}
					onRefresh={() => evaluateAlerts(alerts.filter((alert) => alert.isActive))}
					contentContainerStyle={{ paddingBottom: 32 }}
				/>
			)}
		</View>
	);
};

const styles = StyleSheet.create({
	container: {
		flex: 1,
		padding: 20,
	},
	title: {
		fontSize: 28,
		fontWeight: 'bold',
		marginBottom: 20,
	},
	form: {
		borderWidth: 1,
		borderRadius: 12,
		padding: 16,
		marginBottom: 20,
	},
	formLabel: {
		fontSize: 14,
		marginBottom: 6,
	},
	input: {
		borderWidth: 1,
		borderRadius: 8,
		padding: 10,
		marginBottom: 12,
	},
	row: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		marginBottom: 12,
	},
	rowItem: {
		flex: 1,
		marginRight: 8,
	},
	optionGroup: {
		flexDirection: 'row',
			columnGap: 8,
	},
	optionButton: {
		flex: 1,
		borderRadius: 8,
		paddingVertical: 10,
		alignItems: 'center',
		borderWidth: 1,
			borderColor: 'transparent',
	},
	alertCard: {
		borderWidth: 1,
		borderRadius: 12,
		padding: 16,
		marginBottom: 12,
	},
	alertHeader: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		marginBottom: 4,
	},
	alertSymbol: {
		fontSize: 18,
		fontWeight: 'bold',
	},
	alertType: {
		fontSize: 12,
		opacity: 0.7,
	},
	alertSubtitle: {
		fontSize: 14,
		marginBottom: 6,
	},
	alertStatus: {
		fontSize: 12,
		marginBottom: 10,
		color: 'gray',
	},
	alertActions: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
	},
	deleteButton: {
		padding: 8,
	},
	emptyState: {
		textAlign: 'center',
		marginTop: 40,
		fontSize: 16,
	},
	tokenCard: {
		borderWidth: 2,
		borderRadius: 12,
		padding: 16,
		marginBottom: 20,
	},
	tokenLabel: {
		fontSize: 16,
		fontWeight: '600',
		marginBottom: 6,
	},
	tokenSubtext: {
		fontSize: 14,
		lineHeight: 20,
	},
	tokenText: {
		fontSize: 12,
		marginBottom: 12,
	},
});

export default AlertsScreen;
