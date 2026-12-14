import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Wallet } from 'lucide-react-native';
import { layout, spacing } from '@/constants/layout';
import { Card } from '@/components/ui/Card';
import { DetailRows } from '@/components/ui/DetailRows';
import { EmptyState } from '@/components/ui/EmptyState';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { formatHolding, formatUsdValue } from '@/utils/portfolio';
import type { NetworkHolding } from '@/components/assets/holdings';

export interface CoinHolding {
  /** Decimal string from the server. */
  quantity: string;
  /** USD value from the server; `null` when the coin has no price yet. */
  valueUsd: number | null;
}

export interface HoldingSectionProps {
  coinName: string;
  symbol: string;
  /** `null`: the customer holds none of it. */
  holding: CoinHolding | null;
  /** First load of the wallets with nothing cached. */
  loading: boolean;
  networks: readonly NetworkHolding[];
  hidden: boolean;
  /** The one way forward when nothing is held. Respects the trading switch. */
  onBuy: () => void;
}

const MASK = '••••';

/** What the customer holds of this coin, in total and on each network. Nothing held offers Buy. */
export function HoldingSection({ coinName, symbol, holding, loading, networks, hidden, onBuy }: HoldingSectionProps) {
  return (
    <View testID="coin-holding">
      <SectionHeader title="Your holding" />
      {loading ? (
        <Card accessibilityLabel="Loading your holding" accessibilityRole="progressbar" style={styles.card}>
          <Skeleton width={150} height={22} />
          <Skeleton width={90} height={14} />
        </Card>
      ) : holding === null ? (
        <Card>
          <EmptyState
            icon={Wallet}
            title={`You don't hold ${coinName} yet`}
            body="Buy it with your naira balance, or receive it from another wallet."
            actionLabel={`Buy ${coinName}`}
            onAction={onBuy}
          />
        </Card>
      ) : (
        <Card>
          <View
            accessible
            accessibilityLabel={
              hidden
                ? `${coinName} holding hidden`
                : `You hold ${formatHolding(holding.quantity)} ${symbol}, ${holding.valueUsd === null ? 'no price yet' : `worth ${formatUsdValue(holding.valueUsd)}`}`
            }
            style={styles.total}
          >
            <Text variant="title" tabular numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} importantForAccessibility="no">
              {`${hidden ? MASK : formatHolding(holding.quantity)} ${symbol}`}
            </Text>
            <Text variant="caption" color="textSecondary" tabular importantForAccessibility="no">
              {holding.valueUsd === null ? 'No price yet' : `≈ ${hidden ? MASK : formatUsdValue(holding.valueUsd)}`}
            </Text>
          </View>
          {networks.length > 0 ? (
            <View style={styles.networks}>
              <DetailRows
                card={false}
                rows={networks.map((row) => ({
                  label: row.network,
                  value: `${hidden ? MASK : formatHolding(row.balance)} ${symbol}`,
                }))}
              />
            </View>
          ) : null}
        </Card>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: layout.cardPadding, gap: spacing.sm },
  total: { padding: layout.cardPadding, gap: 2 },
  networks: { paddingHorizontal: layout.cardPadding },
});
