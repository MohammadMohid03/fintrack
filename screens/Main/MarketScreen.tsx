import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, FlatList, ActivityIndicator,
  TouchableOpacity, TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useStore } from '../../store/useStore';
import { getTheme } from '../../theme/theme';
import { getTopStocks, searchStocks } from '../../services/stockApi';
import { getTopCryptos, searchCryptos } from '../../services/coingecko';
import AssetCard from '../../components/AssetCard';
import Ionicons from '@expo/vector-icons/Ionicons';

type MarketDataType = {
  key: string;
  name: string;
  symbol: string;
  price: number;
  change24h: number;
  logoUrl?: string;
  type: 'crypto' | 'stock';
  coinId?: string;
};

const MarketScreen = () => {
  const theme = useStore((state) => state.theme);
  const colors = getTheme(theme);
  const [activeTab, setActiveTab] = useState<'Crypto' | 'Stocks'>('Crypto');
  const [loading, setLoading] = useState(true);
  const [marketData, setMarketData] = useState<MarketDataType[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let isActive = true;

    const loadData = async () => {
      if (!isActive) return;
      setLoading(true);
      setMarketData([]);

      try {
        let data: MarketDataType[] = [];
        if (searchQuery) {
          if (activeTab === 'Stocks') {
            const searchData = await searchStocks(searchQuery);
            data = searchData
              .filter((stock: any) => stock.symbol)
              .map((stock: any) => ({
              key: `stock-${stock.symbol}`,
              name: stock.description || stock.symbol,
              symbol: stock.symbol,
              price: 0,
              change24h: 0,
              type: 'stock',
            }));
          } else {
            const searchData = await searchCryptos(searchQuery);
            data = searchData.map((coin: any) => ({
              key: `crypto-${coin.id}`,
              coinId: coin.id,
              name: coin.name,
              symbol: coin.symbol,
              price: 0,
              change24h: 0,
              logoUrl: coin.large,
              type: 'crypto',
            }));
          }
        } else if (activeTab === 'Stocks') {
          const stocks = await getTopStocks();
          data = stocks.map((stock: any) => ({
            key: `stock-${stock.symbol}`,
            name: stock.symbol,
            symbol: stock.symbol,
            price: stock.price || 0,
            change24h: stock.changePercent || 0,
            type: 'stock',
          }));
        } else {
          const cryptos = await getTopCryptos();
          data = cryptos.map((coin: any) => ({
            key: `crypto-${coin.id}`,
            coinId: coin.id,
            name: coin.name,
            symbol: coin.symbol,
            price: coin.current_price || 0,
            change24h: coin.price_change_percentage_24h || 0,
            logoUrl: coin.image,
            type: 'crypto',
          }));
        }

        const uniqueData = Array.from(new Map(data.map((item) => [item.key, item])).values());

        if (isActive) setMarketData(uniqueData);
      } catch (error) {
        console.error("Failed to fetch market data:", error);
      } finally {
        if (isActive) setLoading(false);
      }
    };

    const handler = setTimeout(() => { loadData(); }, 300);
    return () => { isActive = false; clearTimeout(handler); };
  }, [searchQuery, activeTab]);

  const renderSearchBar = () => (
    <View style={[styles.searchContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Ionicons name="search" size={20} color={colors.textTertiary} />
      <TextInput 
        style={[styles.searchInput, { color: colors.text }]} 
        placeholder={`Search ${activeTab}...`} 
        placeholderTextColor={colors.textTertiary} 
        value={searchQuery} 
        onChangeText={setSearchQuery} 
      />
      {searchQuery.length > 0 && (
        <TouchableOpacity onPress={() => setSearchQuery('')}>
          <Ionicons name="close-circle" size={20} color={colors.textTertiary} />
        </TouchableOpacity>
      )}
    </View>
  );
  
  const renderTabs = () => (
    <View style={styles.tabContainer}>
      <TouchableOpacity 
        style={[
          styles.tab, 
          activeTab === 'Crypto' && { 
            backgroundColor: colors.primaryLight,
            borderColor: colors.primary 
          }
        ]} 
        onPress={() => { 
          if (activeTab !== 'Crypto') { 
            setActiveTab('Crypto'); 
            setSearchQuery(''); 
          } 
        }}
      >
        <Ionicons 
          name="logo-bitcoin" 
          size={20} 
          color={activeTab === 'Crypto' ? colors.primary : colors.textSecondary} 
        />
        <Text style={[
          styles.tabText, 
          { color: activeTab === 'Crypto' ? colors.primary : colors.textSecondary }
        ]}>
          Crypto
        </Text>
      </TouchableOpacity>
      
      <TouchableOpacity 
        style={[
          styles.tab, 
          activeTab === 'Stocks' && { 
            backgroundColor: colors.primaryLight,
            borderColor: colors.primary 
          }
        ]} 
        onPress={() => { 
          if (activeTab !== 'Stocks') { 
            setActiveTab('Stocks'); 
            setSearchQuery(''); 
          } 
        }}
      >
        <Ionicons 
          name="trending-up" 
          size={20} 
          color={activeTab === 'Stocks' ? colors.primary : colors.textSecondary} 
        />
        <Text style={[
          styles.tabText, 
          { color: activeTab === 'Stocks' ? colors.primary : colors.textSecondary }
        ]}>
          Stocks
        </Text>
      </TouchableOpacity>
    </View>
  );
  
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>Market</Text>
      {renderSearchBar()}
      {renderTabs()}
      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={marketData}
          keyExtractor={(item) => item.key}
          renderItem={({ item }) => (
            <AssetCard
              id={item.type === 'crypto' ? item.coinId : undefined}
              type={item.type}
              name={item.name}
              symbol={item.symbol}
              price={item.price}
              change24h={item.change24h || 0}
              logoUrl={item.logoUrl}
            />
          )}
          ListEmptyComponent={
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No results found.
            </Text>
          }
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { 
    flex: 1 
  },
  title: { 
    fontSize: 32, 
    fontWeight: 'bold', 
    paddingHorizontal: 20, 
    paddingTop: 20,
    letterSpacing: -0.5,
  },
  searchContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    borderRadius: 12, 
    marginHorizontal: 20, 
    paddingHorizontal: 14, 
    marginTop: 16,
    height: 48,
    borderWidth: 1,
  },
  searchInput: { 
    flex: 1, 
    marginLeft: 10, 
    fontSize: 16,
  },
  tabContainer: { 
    flexDirection: 'row', 
    marginTop: 20, 
    marginBottom: 12, 
    paddingHorizontal: 20,
    gap: 12,
  },
  tab: { 
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: 'transparent',
    gap: 8,
  },
  tabText: { 
    fontSize: 15, 
    fontWeight: '600',
  },
  emptyText: { 
    textAlign: 'center', 
    marginTop: 50, 
    fontSize: 16,
  },
});

export default MarketScreen;