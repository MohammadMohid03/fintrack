import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, Alert } from 'react-native';
import { LineChart, PieChart } from 'react-native-chart-kit';
import { Dimensions } from 'react-native';
import { onSnapshot } from 'firebase/firestore';
import { useStore } from '../../store/useStore';
import { getTheme } from '../../theme/theme';
import AssetCard from '../../components/AssetCard';
import { Asset, Transaction } from '../../types';
import { auth, getUserCollectionRef } from '../../services/firebase';
import { deleteDoc, doc } from 'firebase/firestore';
import { getCryptoQuotes } from '../../services/coingecko';
import { fetchMultipleStockQuotes } from '../../services/stockApi';
import { getPortfolioInsights } from '../../services/gemini';

const screenWidth = Dimensions.get('window').width;
const PIE_COLORS = ['#3B82F6', '#8B5CF6', '#10B981', '#F59E0B', '#EF4444', '#06B6D4', '#EC4899'];

interface EnrichedAsset extends Asset {
  currentPrice: number;
  changePercent24h: number;
  currentValue: number;
  costBasis: number;
  profitLoss: number;
}

const PortfolioScreen = () => {
  const theme = useStore((state) => state.theme);
  const setPortfolio = useStore((state) => state.setPortfolio);
  const setTransactions = useStore((state) => state.setTransactions);
  const colors = getTheme(theme);

  const [portfolio, setPortfolioState] = useState<Asset[]>([]);
  const [transactions, setTransactionsState] = useState<Transaction[]>([]);
  const [enrichedPortfolio, setEnrichedPortfolio] = useState<EnrichedAsset[]>([]);
  const [loadingPortfolio, setLoadingPortfolio] = useState(true);
  const [loadingQuotes, setLoadingQuotes] = useState(false);
  const [insights, setInsights] = useState<string | null>(null);
  const [loadingInsights, setLoadingInsights] = useState(false);
  const [removingAssetId, setRemovingAssetId] = useState<string | null>(null);

  useEffect(() => {
    if (!auth.currentUser) {
      return;
    }

    const portfolioRef = getUserCollectionRef(auth.currentUser.uid, 'portfolio');
    const unsubscribePortfolio = onSnapshot(portfolioRef, (snapshot) => {
      const items = snapshot.docs.map((snapshotDoc) => ({
        id: snapshotDoc.id,
        ...(snapshotDoc.data() as Omit<Asset, 'id'>),
      }));
      setPortfolioState(items as Asset[]);
      setPortfolio(items as Asset[]);
      setLoadingPortfolio(false);
    });

    const transactionsRef = getUserCollectionRef(auth.currentUser.uid, 'transactions');
    const unsubscribeTransactions = onSnapshot(transactionsRef, (snapshot) => {
      const items = snapshot.docs.map((snapshotDoc) => ({
        id: snapshotDoc.id,
        ...(snapshotDoc.data() as Omit<Transaction, 'id'>),
      }));
      setTransactionsState(items as Transaction[]);
      setTransactions(items as Transaction[]);
    });

    return () => {
      unsubscribePortfolio();
      unsubscribeTransactions();
    };
  }, [setPortfolio, setTransactions]);

  useEffect(() => {
    const fetchRealtimeData = async () => {
      if (!portfolio.length) {
        setEnrichedPortfolio([]);
        return;
      }

      setLoadingQuotes(true);

      const cryptoAssets = portfolio.filter((asset) => asset.type === 'crypto');
      const stockAssets = portfolio.filter((asset) => asset.type === 'stock');

      const [cryptoQuotes, stockQuotes] = await Promise.all([
        getCryptoQuotes(cryptoAssets.map((asset) => asset.apiId || asset.symbol)),
        fetchMultipleStockQuotes(stockAssets.map((asset) => asset.symbol)),
      ]);

      const nextPortfolio = portfolio.map((asset) => {
        let currentPrice = asset.buyPrice;
        let changePercent24h = 0;
        const quantity = asset.quantity ?? 0;

        if (asset.type === 'crypto') {
          const quote = cryptoQuotes[(asset.apiId || asset.symbol).toLowerCase()];
          if (quote) {
            currentPrice = quote.price;
            changePercent24h = quote.changePercent24h ?? 0;
          }
        } else {
          const quote = stockQuotes[asset.symbol.toUpperCase()];
          if (quote) {
            currentPrice = quote.price ?? asset.buyPrice;
            changePercent24h = quote.changePercent ?? 0;
          }
        }

        const currentValue = currentPrice * quantity;
        const costBasis = (asset.buyPrice ?? 0) * quantity;
        const profitLoss = currentValue - costBasis;

        return {
          ...asset,
          currentPrice,
          changePercent24h,
          currentValue,
          costBasis,
          profitLoss,
        } as EnrichedAsset;
      });

      setEnrichedPortfolio(nextPortfolio);
      setLoadingQuotes(false);
    };

    fetchRealtimeData();
  }, [portfolio]);

  const summary = useMemo(() => {
    const totalValue = enrichedPortfolio.reduce((sum, asset) => sum + asset.currentValue, 0);
    const totalCost = enrichedPortfolio.reduce((sum, asset) => sum + asset.costBasis, 0);
    const profitLoss = totalValue - totalCost;
    const profitLossPercent = totalCost > 0 ? (profitLoss / totalCost) * 100 : 0;
    const change24hValue = enrichedPortfolio.reduce(
      (sum, asset) => sum + asset.currentValue * (asset.changePercent24h / 100),
      0
    );
    const change24hPercent = totalValue > 0 ? (change24hValue / totalValue) * 100 : 0;

    return {
      totalValue,
      totalCost,
      profitLoss,
      profitLossPercent,
      change24hValue,
      change24hPercent,
    };
  }, [enrichedPortfolio]);

  useEffect(() => {
    const shouldFetchInsights = Boolean(
      process.env.EXPO_PUBLIC_GEMINI_API_KEY && enrichedPortfolio.length
    );
    if (!shouldFetchInsights) {
      setInsights(null);
      return;
    }

    let cancelled = false;

    const fetchInsights = async () => {
      try {
        setLoadingInsights(true);
        const payload = {
          assets: enrichedPortfolio.map((asset) => ({
            symbol: asset.symbol,
            allocation: summary.totalValue ? asset.currentValue / summary.totalValue : 0,
            profitLossPercent:
              asset.costBasis > 0 ? (asset.profitLoss / asset.costBasis) * 100 : 0,
          })),
          totalValue: summary.totalValue,
          profitLossPercent: summary.profitLossPercent,
        };
        const result = await getPortfolioInsights(payload);
        if (!cancelled) {
          setInsights(result ?? null);
        }
      } catch (error) {
        console.warn('Failed to fetch portfolio insights:', error);
      } finally {
        if (!cancelled) {
          setLoadingInsights(false);
        }
      }
    };

    fetchInsights();

    return () => {
      cancelled = true;
    };
  }, [enrichedPortfolio, summary.totalValue, summary.profitLossPercent]);

  const pieData = useMemo(() => {
    if (!enrichedPortfolio.length || summary.totalValue === 0) {
      return [];
    }

    return enrichedPortfolio.map((asset, index) => ({
      name: asset.symbol.toUpperCase(),
      value: asset.currentValue,
      color: PIE_COLORS[index % PIE_COLORS.length],
      legendFontColor: colors.text,
      legendFontSize: 12,
    }));
  }, [colors.text, enrichedPortfolio, summary.totalValue]);

  const handleRemoveAsset = useCallback(
    (asset: EnrichedAsset) => {
      if (!auth.currentUser) {
        return;
      }

      Alert.alert(
        'Remove Asset',
        `Remove ${asset.name} from your portfolio? This does not delete past transactions.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: async () => {
              try {
                setRemovingAssetId(asset.id);
                const collectionRef = getUserCollectionRef(auth.currentUser!.uid, 'portfolio');
                await deleteDoc(doc(collectionRef, asset.id));
              } catch (error) {
                Alert.alert('Unable to remove asset', 'Please try again.');
              } finally {
                setRemovingAssetId(null);
              }
            },
          },
        ]
      );
    },
    []
  );

  const lineChartData = useMemo(() => {
    if (!transactions.length) {
      return {
        labels: ['Start'],
        datasets: [
          {
            data: [summary.totalCost],
            color: (opacity = 1) => `rgba(59, 130, 246, ${opacity})`,
            strokeWidth: 3,
          },
        ],
      };
    }

    const sorted = [...transactions].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    const running: number[] = [];
    const labels: string[] = [];
    let cumulative = 0;

    sorted.forEach((transaction, index) => {
      const value = transaction.quantity * transaction.price * (transaction.type === 'buy' ? 1 : -1);
      cumulative += value;
      running.push(cumulative);
      labels.push(index % 3 === 0 ? new Date(transaction.date).toLocaleDateString() : '');
    });

    return {
      labels: labels.slice(-6),
      datasets: [
        {
          data: running.slice(-6),
          color: (opacity = 1) => `rgba(59, 130, 246, ${opacity})`,
          strokeWidth: 3,
        },
      ],
    };
  }, [transactions, summary.totalCost]);

  const renderHeader = () => (
    <View>
      <View style={styles.header}>
        <Text style={styles.subTitle}>Total Balance</Text>
        {loadingPortfolio || loadingQuotes ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <Text style={[styles.balance, { color: colors.text }]}>
            ${summary.totalValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </Text>
        )}
        <View style={styles.metricsRow}>
          <View style={styles.metricBlock}>
            <Text style={styles.metricLabel}>Profit / Loss</Text>
            <Text style={{ color: summary.profitLoss >= 0 ? colors.accent : colors.error }}>
              ${summary.profitLoss.toFixed(2)} ({summary.profitLossPercent.toFixed(2)}%)
            </Text>
          </View>
          <View style={styles.metricBlock}>
            <Text style={styles.metricLabel}>24h Change</Text>
            <Text style={{ color: summary.change24hValue >= 0 ? colors.accent : colors.error }}>
              ${summary.change24hValue.toFixed(2)} ({summary.change24hPercent.toFixed(2)}%)
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.chartSection}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Portfolio Value</Text>
        <LineChart
          data={lineChartData}
          width={screenWidth - 72}
          height={200}
          chartConfig={{
            backgroundColor: colors.card,
            backgroundGradientFrom: colors.card,
            backgroundGradientTo: colors.card,
            decimalPlaces: 2,
            color: (opacity = 1) => `rgba(59, 130, 246, ${opacity})`,
            labelColor: () => colors.text,
            propsForLabels: {
              fontSize: 10,
            },
          }}
          bezier
          style={styles.chart}
        />
      </View>

      {pieData.length > 0 && (
        <View style={styles.chartSection}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Holdings Allocation</Text>
          <PieChart
            data={pieData.map((entry) => ({
              name: entry.name,
              population: entry.value,
              color: entry.color,
              legendFontColor: entry.legendFontColor,
              legendFontSize: entry.legendFontSize,
            }))}
            width={screenWidth - 72}
            height={220}
            accessor="population"
            chartConfig={{
              color: () => colors.text,
              labelColor: () => colors.text,
            }}
            paddingLeft="16"
            backgroundColor="transparent"
          />
        </View>
      )}

      {loadingInsights ? (
        <ActivityIndicator color={colors.primary} style={{ marginVertical: 16 }} />
      ) : insights ? (
        <View style={[styles.insightCard, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>AI Insights</Text>
          <Text style={[styles.insightText, { color: colors.text }]}>{insights}</Text>
        </View>
      ) : null}

      <Text style={[styles.assetsTitle, { color: colors.text }]}>Your Assets</Text>
    </View>
  );

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 20, paddingBottom: 32 }}
      data={enrichedPortfolio}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={renderHeader}
      renderItem={({ item }) => (
        <AssetCard
          id={item.type === 'crypto' ? item.apiId : undefined}
          type={item.type}
          name={item.name}
          symbol={item.symbol}
          price={item.currentPrice}
          change24h={item.changePercent24h}
          quantity={item.quantity}
          onRemove={() => handleRemoveAsset(item)}
          isRemoving={removingAssetId === item.id}
        />
      )}
      ListEmptyComponent={
        !loadingPortfolio && !loadingQuotes ? (
          <Text style={[styles.emptyState, { color: colors.text }]}>No assets yet. Add one from the market tab.</Text>
        ) : null
      }
    />
  );
};

const styles = StyleSheet.create({
  header: {
    marginBottom: 24,
    padding: 20,
    backgroundColor: 'rgba(59, 130, 246, 0.05)',
    borderRadius: 16,
  },
  subTitle: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 8,
    fontWeight: '500',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  balance: {
    fontSize: 40,
    fontWeight: 'bold',
    letterSpacing: -1,
  },
  metricsRow: {
    flexDirection: 'row',
    columnGap: 12,
    marginTop: 16,
  },
  metricBlock: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    padding: 12,
    borderRadius: 12,
  },
  metricLabel: {
    fontSize: 11,
    color: '#64748B',
    marginBottom: 6,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  chartSection: {
    marginBottom: 24,
    padding: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    borderRadius: 16,
    overflow: 'hidden',
  },
  chart: {
    borderRadius: 12,
    marginTop: 12,
    marginLeft: -8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  insightCard: {
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 18,
    marginBottom: 24,
    backgroundColor: 'rgba(139, 92, 246, 0.05)',
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
  },
  insightText: {
    fontSize: 14,
    lineHeight: 22,
    marginTop: 8,
    letterSpacing: 0.2,
  },
  assetsTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 16,
    marginTop: 8,
  },
  emptyState: {
    textAlign: 'center',
    marginTop: 60,
    fontSize: 16,
    color: '#94A3B8',
    fontWeight: '500',
  },
});

export default PortfolioScreen;