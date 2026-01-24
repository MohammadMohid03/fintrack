import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { getTheme } from '../theme/theme';
import { useStore } from '../store/useStore';
import LogoFallback from './LogoFallback';
import { MainStackParamList } from '../types';

// Define the navigation prop type
type MainScreenNavigationProp = NativeStackNavigationProp<MainStackParamList, 'AddAsset'>;

// Define the component's props interface
interface AssetCardProps {
  name: string;
  symbol: string;
  price: number;
  change24h: number;
  quantity?: number;
  logoUrl?: string;
  id?: string;
  type?: 'crypto' | 'stock';
  onRemove?: () => void;
  isRemoving?: boolean;
}

const AssetCard: React.FC<AssetCardProps> = ({
  id,
  type = 'crypto',
  name,
  symbol,
  price,
  change24h,
  quantity,
  logoUrl,
  onRemove,
  isRemoving,
}) => {
  const theme = useStore((state) => state.theme);
  const colors = getTheme(theme);
  const navigation = useNavigation<MainScreenNavigationProp>();

  const hasHoldings = typeof quantity === 'number' && quantity > 0;
  const totalValue = hasHoldings ? (price * quantity!).toFixed(2) : '0';
  const isPositive = change24h >= 0;

  const handlePress = () => {
    navigation.navigate('AddAsset', {
      symbol,
      name,
      id: type === 'crypto' ? id : undefined,
      type,
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
      <TouchableOpacity style={styles.content} onPress={handlePress}>
        {logoUrl ? (
          <Image source={{ uri: logoUrl }} style={styles.logo} />
        ) : (
          <LogoFallback symbol={symbol} />
        )}

        <View style={styles.nameContainer}>
          <Text style={[styles.name, { color: colors.text }]}>{name}</Text>
          <Text style={styles.symbol}>{symbol.toUpperCase()}</Text>
        </View>

        <View style={styles.priceContainer}>
          <Text style={[styles.price, { color: colors.text }]}>${price.toFixed(2)}</Text>
          <View style={styles.changeContainer}>
            <Ionicons
              name={isPositive ? 'caret-up' : 'caret-down'}
              color={isPositive ? colors.accent : colors.error}
              size={14}
            />
            <Text style={{ color: isPositive ? colors.accent : colors.error }}>
              {change24h.toFixed(2)}%
            </Text>
          </View>
        </View>

        <View style={styles.holdingContainer}>
          {hasHoldings ? (
            <>
              <Text style={[styles.holdingValue, { color: colors.text }]}>${totalValue}</Text>
              <Text style={styles.holdingQuantity}>{quantity} {symbol.toUpperCase()}</Text>
            </>
          ) : null}
        </View>
      </TouchableOpacity>

      {onRemove ? (
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={onRemove}
          disabled={isRemoving}
        >
          <Ionicons name="trash" size={18} color={isRemoving ? colors.border : colors.error} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    borderBottomWidth: 1,
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  logo: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginRight: 12,
  },
  nameContainer: {
    flex: 1.5,
    justifyContent: 'center',
  },
  name: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  symbol: {
    fontSize: 13,
    color: '#94A3B8',
    fontWeight: '500',
  },
  priceContainer: {
    flex: 1.5,
    alignItems: 'flex-end',
  },
  price: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  changeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.03)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  holdingContainer: {
    flex: 2,
    alignItems: 'flex-end',
    paddingLeft: 10,
  },
  holdingValue: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 2,
  },
  holdingQuantity: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '500',
  },
  deleteButton: {
    padding: 10,
    marginLeft: 4,
    borderRadius: 8,
  },
});

export default AssetCard;