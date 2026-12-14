import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { ChangePill } from '@/components/ui/ChangePill';
import { ListRow } from '@/components/ui/ListRow';
import { Text } from '@/components/ui/Text';
import { formatSpokenChange } from '@/utils/market';
import { formatHolding, formatUsdValue } from '@/utils/portfolio';
import type { AssetHolding } from './holdings';

export interface HoldingRowProps {
  holding: AssetHolding;
  logoUri: string;
  hidden: boolean;
  onPress: () => void;
}

const MASK = '••••';

/**
 * One coin in the crypto list: logo, name, the amount held, the value and the 24h move.
 * A coin with no price shows "No price yet" where the value goes, never $0.00.
 */
export function HoldingRow({ holding, logoUri, hidden, onPress }: HoldingRowProps) {
  const { symbol, name, quantity, valueUsd, change24h } = holding;
  const amount = formatHolding(quantity);
  const value = valueUsd === null ? null : formatUsdValue(valueUsd);

  const spoken = hidden
    ? `${name}, balance hidden`
    : [
        name,
        `${amount} ${symbol}`,
        value === null ? 'no price yet' : `worth ${value}`,
        value === null ? null : formatSpokenChange(change24h),
      ]
        .filter(Boolean)
        .join(', ');

  return (
    <ListRow
      testID={`holding-${symbol}`}
      leading={<Avatar name={name} imageUri={logoUri} size="sm" decorative />}
      title={name}
      subtitle={`${hidden ? MASK : amount} ${symbol}`}
      trailing={
        <View style={styles.end}>
          {value === null ? (
            <Text variant="caption" color="textSecondary" align="right">
              No price yet
            </Text>
          ) : (
            <>
              <Text variant="figure" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} align="right">
                {hidden ? MASK : value}
              </Text>
              <ChangePill value={change24h} />
            </>
          )}
        </View>
      }
      onPress={onPress}
      accessibilityLabel={spoken}
    />
  );
}

const styles = StyleSheet.create({
  end: { alignItems: 'flex-end', gap: 2, maxWidth: 140 },
});
