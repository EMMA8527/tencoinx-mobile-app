import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii } from '@/constants/layout';
import { Text } from '@/components/ui/Text';

export interface CoinMarkProps {
  /** The logo's address. Missing or broken shows the first letter of `name`. */
  uri?: string;
  name: string;
  /** 24 in a field, 32 in a list row. */
  size?: 'field' | 'row';
}

/** A coin or network logo in a round well. Decorative: the name is always beside it. */
export function CoinMark({ uri, name, size = 'row' }: CoinMarkProps) {
  const { colors } = useTheme();
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const side = size === 'field' ? layout.coinLogo : layout.coinLogoRow;
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.well, { width: side, height: side, backgroundColor: colors.surfaceLight }]}
    >
      {uri && uri !== failedUri ? (
        <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" onError={() => setFailedUri(uri)} />
      ) : (
        <Text variant="captionStrong" color="textSecondary">
          {name.slice(0, 1).toUpperCase()}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  well: { borderRadius: radii.full, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
});
