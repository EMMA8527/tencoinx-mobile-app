import React from 'react';
import { StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { layout, radii } from '@/constants/layout';
import type { TradeAsset } from '@/types/crypto';
import { CryptoLogo } from '@/utils/crypto';

export function CoinLogo({ asset, size }: { asset: TradeAsset; size: 'field' | 'row' }) {
  return (
    <Image
      source={{ uri: asset.logoUrl ?? CryptoLogo(asset.symbol) }}
      style={size === 'row' ? styles.row : styles.field}
      contentFit="contain"
      accessible={false}
    />
  );
}

const styles = StyleSheet.create({
  field: { width: layout.coinLogo, height: layout.coinLogo, borderRadius: radii.full },
  row: { width: layout.coinLogoRow, height: layout.coinLogoRow, borderRadius: radii.full },
});
