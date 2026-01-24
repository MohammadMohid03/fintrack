import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, Button, TextInput,
  ActivityIndicator, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useStore } from '../../store/useStore';
import { getTheme } from '../../theme/theme';
import { MainStackParamList } from '../../types';
import { getCryptoQuote } from '../../services/coingecko';
import { fetchStockQuote } from '../../services/stockApi';
import { addDoc, getDocs, query, updateDoc, where } from 'firebase/firestore';
import { auth, getUserCollectionRef } from '../../services/firebase';

// Define the type for the route params
type AddAssetScreenRouteProp = RouteProp<MainStackParamList, 'AddAsset'>;

const AddAssetScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const route = useRoute<AddAssetScreenRouteProp>();
  const { symbol, name, id, type } = route.params;

  const theme = useStore((state) => state.theme);
  const colors = getTheme(theme);

  const [livePrice, setLivePrice] = useState<number | null>(null);
  const [liveChange, setLiveChange] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState('');
  const [buyPrice, setBuyPrice] = useState('');
  const [saving, setSaving] = useState(false);

  // Determine if the asset is crypto or stock
  const assetType = type ?? (id ? 'crypto' : 'stock');
  const isCrypto = assetType === 'crypto';

  useEffect(() => {
    const getPrice = async () => {
      setLoading(true);
      setLivePrice(null);

      try {
        let price: number | null = null;
        let change: number | null = null;

        if (isCrypto && id) {
          const quote = await getCryptoQuote(id);
          if (quote) {
            price = quote.price;
            change = quote.changePercent24h;
          }
        } else if (!isCrypto) {
          const quote = await fetchStockQuote(symbol);
          price = quote ? quote.price : null;
          change = quote ? quote.changePercent : null;
        }

        if (typeof price === 'number' && !Number.isNaN(price)) {
          setLivePrice(price);
          setBuyPrice(price.toString());
          setLiveChange(change ?? null);
        } else {
          setBuyPrice('');
          setLiveChange(null);
        }
      } catch (error) {
        console.error('Failed to load asset price:', error);
        setBuyPrice('');
        setLiveChange(null);
      } finally {
        setLoading(false);
      }
    };

    getPrice();
  }, [assetType, id, symbol, isCrypto]);

  const handleSave = async () => {
    if (saving) {
      return;
    }

    const quant = parseFloat(quantity);
    const price = parseFloat(buyPrice);

    if (isNaN(quant) || isNaN(price) || quant <= 0 || price <= 0) {
      Alert.alert('Invalid Input', 'Please enter valid quantity and price.');
      return;
    }

    if (!auth.currentUser) {
      Alert.alert('Error', 'You must be logged in to add assets.');
      return;
    }

    try {
      setSaving(true);
      const portfolioCollectionRef = getUserCollectionRef(auth.currentUser.uid, 'portfolio');
      const identifier = id || symbol.toLowerCase();

      const existingSnapshot = await getDocs(
        query(portfolioCollectionRef, where('apiId', '==', identifier))
      );

      if (!existingSnapshot.empty) {
        const docSnapshot = existingSnapshot.docs[0];
        const data = docSnapshot.data() as any;
        const currentQuantity = Number(data.quantity) || 0;
        const currentBuyPrice = Number(data.buyPrice) || 0;
        const totalCost = currentQuantity * currentBuyPrice + quant * price;
        const newQuantity = currentQuantity + quant;
        const averagePrice = newQuantity > 0 ? totalCost / newQuantity : price;

        await updateDoc(docSnapshot.ref, {
          quantity: newQuantity,
          buyPrice: averagePrice,
          updatedAt: new Date().toISOString(),
        });
      } else {
        await addDoc(portfolioCollectionRef, {
          type: assetType,
          apiId: identifier,
          symbol,
          name,
          quantity: quant,
          buyPrice: price,
          createdAt: new Date().toISOString(),
        });
      }

      const transactionsCollectionRef = getUserCollectionRef(auth.currentUser.uid, 'transactions');
      await addDoc(transactionsCollectionRef, {
        assetId: identifier,
        assetType,
        symbol,
        name,
        type: 'buy',
        quantity: quant,
        price,
        date: new Date().toISOString(),
      });

      Alert.alert('Success', `${name} has been added to your portfolio!`);
      if (navigation.canGoBack()) {
        navigation.goBack();
      } else {
        navigation.navigate('MainTabs');
      }

    } catch (error) {
      console.error("Error adding document: ", error);
      Alert.alert('Error', 'Could not save asset. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>{name}</Text>
          <Text style={[styles.symbol, { color: 'gray' }]}>{symbol.toUpperCase()}</Text>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }}/>
        ) : (
          <View style={styles.formContainer}>
            <Text style={[styles.livePriceLabel, { color: 'gray' }]}>Live Price</Text>
            <Text style={[styles.livePrice, { color: colors.primary }]}>
              ${livePrice?.toLocaleString() ?? 'Price not available'}
            </Text>
            {liveChange !== null && (
              <Text style={[styles.liveChange, { color: liveChange >= 0 ? colors.accent : colors.error }]}>
                {liveChange.toFixed(2)}% (24h)
              </Text>
            )}

            <Text style={[styles.label, { color: colors.text }]}>Quantity</Text>
            <TextInput
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.card }]}
              placeholder="e.g., 1.5"
              placeholderTextColor="gray"
              keyboardType="numeric"
              value={quantity}
              onChangeText={setQuantity}
            />

            <Text style={[styles.label, { color: colors.text }]}>Buy Price (per unit)</Text>
            <TextInput
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.card }]}
              placeholder="Defaults to live price"
              placeholderTextColor="gray"
              keyboardType="numeric"
              value={buyPrice}
              onChangeText={setBuyPrice}
            />

            <Button title={saving ? 'Saving...' : 'Save to Portfolio'} onPress={handleSave} disabled={saving} />
          </View>
        )}
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { padding: 20, alignItems: 'center' },
  title: { fontSize: 28, fontWeight: 'bold' },
  symbol: { fontSize: 18, marginTop: 4 },
  formContainer: { flex: 1, padding: 20 },
  livePriceLabel: { fontSize: 16, textAlign: 'center', marginBottom: 5 },
  livePrice: { fontSize: 32, fontWeight: 'bold', textAlign: 'center', marginBottom: 40 },
  liveChange: { fontSize: 16, textAlign: 'center', marginBottom: 24 },
  label: { fontSize: 16, marginBottom: 8 },
  input: {
    height: 50, borderWidth: 1, borderRadius: 8,
    paddingHorizontal: 10, fontSize: 16, marginBottom: 20,
  },
});

export default AddAssetScreen;