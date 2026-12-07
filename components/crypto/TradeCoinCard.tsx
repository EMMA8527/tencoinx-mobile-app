import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import { ChevronDown } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { Coin } from '@/constants/coins';
import { CryptoLogo } from '@/utils/crypto';

interface TradeCoinCardProps {
  coin: Coin;
  /** Shown under the coin name, e.g. "$1.00". */
  priceText: string;
  onPress: () => void;
}

export default React.memo(function TradeCoinCard({
  coin,
  priceText,
  onPress,
}: TradeCoinCardProps) {
  const { colors } = useTheme();

  const logoUri = coin.logo || CryptoLogo(coin.symbol);

  return (
    <TouchableOpacity
      style={[styles.coinSelector, { backgroundColor: colors.surface, borderColor: colors.border }]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <Image
        source={{ uri: logoUri }}
        style={styles.coinLogo}
        contentFit="contain"
      />
      <View style={styles.coinSelectorInfo}>
        <Text style={[styles.coinSelectorName, { color: colors.text }]}>
          {coin.name} ({coin.symbol})
        </Text>
        <Text style={[styles.coinSelectorRate, { color: colors.textSecondary }]}>
          {priceText}
        </Text>
      </View>
      <ChevronDown size={20} color={colors.textSecondary} />
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  coinSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  coinLogo: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  coinSelectorInfo: {
    flex: 1,
  },
  coinSelectorName: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2,
  },
  coinSelectorRate: {
    fontSize: 12,
  },
});
