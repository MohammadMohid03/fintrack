import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { onSnapshot, query, orderBy } from 'firebase/firestore';
import { auth, getUserCollectionRef } from '../../services/firebase';
import { useStore } from '../../store/useStore';
import { getTheme } from '../../theme/theme';
import { Transaction } from '../../types';

interface FirestoreTransaction extends Transaction {}

const TransactionHistoryScreen = () => {
	const theme = useStore((state) => state.theme);
	const setTransactions = useStore((state) => state.setTransactions);
	const colors = getTheme(theme);
	const [transactions, setLocalTransactions] = useState<FirestoreTransaction[]>([]);

	useEffect(() => {
		if (!auth.currentUser) {
			return;
		}

		const transactionsRef = getUserCollectionRef(auth.currentUser.uid, 'transactions');
		const transactionsQuery = query(transactionsRef, orderBy('date', 'desc'));
		const unsubscribe = onSnapshot(transactionsQuery, (snapshot) => {
			const items = snapshot.docs.map((snapshotDoc) => ({
				id: snapshotDoc.id,
				...(snapshotDoc.data() as Omit<FirestoreTransaction, 'id'>),
			}));
			setLocalTransactions(items);
			setTransactions(items);
		});

		return () => unsubscribe();
	}, [setTransactions]);

	const groupedTransactions = useMemo(() => {
		const groups: Record<string, FirestoreTransaction[]> = {};
		transactions.forEach((transaction) => {
			const key = new Date(transaction.date).toDateString();
			if (!groups[key]) {
				groups[key] = [];
			}
			groups[key].push(transaction);
		});
		return Object.entries(groups).sort((a, b) => new Date(b[0]).getTime() - new Date(a[0]).getTime());
	}, [transactions]);

	return (
		<FlatList
			style={{ flex: 1, backgroundColor: colors.background }}
			contentContainerStyle={{ padding: 20, paddingBottom: 32 }}
			data={groupedTransactions}
			keyExtractor={([date]) => date}
			renderItem={({ item: [date, items] }) => (
				<View style={styles.section}>
					<Text style={[styles.sectionTitle, { color: colors.text }]}>{date}</Text>
					{items.map((transaction) => {
						const isBuy = transaction.type === 'buy';
						const total = transaction.price * transaction.quantity;
						return (
							<View
								key={transaction.id}
								style={[styles.transactionCard, { backgroundColor: colors.card, borderColor: colors.border }]}
							>
								<View style={styles.transactionHeader}>
									<Text style={[styles.symbol, { color: colors.text }]}>{transaction.symbol}</Text>
									<Text style={[styles.type, { color: isBuy ? colors.accent : colors.error }]}>
										{transaction.type.toUpperCase()}
									</Text>
								</View>
								<Text style={[styles.name, { color: colors.text }]}>{transaction.name}</Text>
								<Text style={styles.meta}>
									{transaction.quantity} @ ${transaction.price.toFixed(2)} • ${total.toFixed(2)}
								</Text>
								<Text style={styles.meta}>{new Date(transaction.date).toLocaleTimeString()}</Text>
							</View>
						);
					})}
				</View>
			)}
			ListEmptyComponent={
				<Text style={[styles.emptyState, { color: colors.text }]}>No transactions recorded yet.</Text>
			}
		/>
	);
};

const styles = StyleSheet.create({
	section: {
		marginBottom: 24,
	},
	sectionTitle: {
		fontSize: 16,
		fontWeight: '600',
		marginBottom: 12,
	},
	transactionCard: {
		borderWidth: 1,
		borderRadius: 12,
		padding: 14,
		marginBottom: 12,
	},
	transactionHeader: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		marginBottom: 4,
	},
	symbol: {
		fontSize: 18,
		fontWeight: '700',
	},
	type: {
		fontSize: 12,
		fontWeight: '600',
	},
	name: {
		fontSize: 14,
		marginBottom: 4,
	},
	meta: {
		fontSize: 12,
		color: 'gray',
	},
	emptyState: {
		textAlign: 'center',
		marginTop: 80,
		fontSize: 16,
	},
});

export default TransactionHistoryScreen;
