import React from 'react';
import { StyleSheet, View } from 'react-native';
import { layout, radii } from '@/constants/layout';
import { Card } from './Card';
import { ChangePill } from './ChangePill';
import { Skeleton } from './Skeleton';
import { Sparkline } from './Sparkline';
import { Text } from './Text';

export interface MarketStat {
  label: string;
  /** Pre-formatted with one compact suffix: "$2.41T", "52.68%". */
  value: string;
  /** 24h change in percent; `null` hides it. */
  change: number | null;
  /** Real samples only, oldest first. Fewer than two draws no chart. */
  series: readonly number[];
}

export type MarketStatCardProps =
  ({ state: 'ready' } & MarketStat) | { state: 'loading' } | { state: 'unavailable'; label: string };

/**
 * One market-wide figure with its 24h move and trend. Three share a row (8 apart). It informs and does not navigate:
 * no press state. A missing figure is an en dash with "Not available right now", never 0.
 */
export function MarketStatCard(props: MarketStatCardProps) {
  if (props.state === 'loading') {
    return (
      <Card style={styles.card} accessibilityLabel="Loading" accessibilityRole="progressbar">
        <Skeleton width="60%" height={12} />
        <Skeleton width="85%" height={18} />
        <Skeleton width="100%" height={24} />
      </Card>
    );
  }

  if (props.state === 'unavailable') {
    return (
      <Card style={styles.card} accessible accessibilityLabel={`${props.label}, not available right now`}>
        <Text variant="caption" color="textSecondary" numberOfLines={1}>
          {props.label}
        </Text>
        <Text variant="figure" color="textSecondary">
          –
        </Text>
        <Text variant="caption" color="textSecondary">
          Not available right now
        </Text>
      </Card>
    );
  }

  const { label, value, change, series } = props;
  const direction =
    change === null ? '' : `, ${change < 0 ? 'down' : 'up'} ${Math.abs(change).toFixed(2)} percent in 24 hours`;
  return (
    <Card style={styles.card} accessible accessibilityLabel={`${label} ${value}${direction}`}>
      <Text variant="caption" color="textSecondary" numberOfLines={1}>
        {label}
      </Text>
      <Text variant="figure" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
        {value}
      </Text>
      <View style={styles.foot}>
        <ChangePill value={change} />
        {series.length >= 2 ? (
          <Sparkline data={series} color={change !== null && change < 0 ? 'danger' : 'success'} style={styles.spark} />
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, minWidth: 0, padding: layout.cardPadding, gap: 4, borderRadius: radii.card },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4, minHeight: 24 },
  spark: { flex: 1, height: 24, maxWidth: 40 },
});
