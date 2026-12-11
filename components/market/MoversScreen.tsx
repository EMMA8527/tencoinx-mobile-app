import React, { useCallback, useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { TrendingDown, TrendingUp } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useMarketUniverse } from '@/hooks/useMarketData';
import { useOffline } from '@/hooks/useOffline';
import { layout } from '@/constants/layout';
import {
  formatCompactUsd,
  rankMovers,
  type AvailableMoverPeriod,
  type MoverKind,
  type MoverPeriod,
} from '@/utils/market';
import { CoinTable } from '@/components/ui/CoinTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { SegmentedControl, type Segment } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import { coinPath, toCoinRow } from './coinRow';
import { FeedBanner } from './FeedBanner';
import { ShowMoreRow } from './ShowMoreRow';

/** Ten rows, then a "Show more" row for the next ten. */
const PAGE = 10;
const BOTTOM_INSET = layout.payButtonRaise + 24;

/** 30d and 1y have no data on the backend yet; they are drawn but cannot be chosen. */
const NOT_YET = 'Not available yet';
const PERIODS: readonly Segment<MoverPeriod>[] = [
  { value: '24h', label: '24h', accessibilityLabel: '24 hours' },
  { value: '7d', label: '7d', accessibilityLabel: '7 days' },
  {
    value: '30d',
    label: '30d',
    accessibilityLabel: '30 days, not available yet',
    disabled: true,
    disabledHint: NOT_YET,
  },
  { value: '1y', label: '1y', accessibilityLabel: '1 year, not available yet', disabled: true, disabledHint: NOT_YET },
];

const COPY: Record<MoverKind, { title: string; subtitle: string; icon: typeof TrendingUp }> = {
  gainers: { title: 'Gainers', subtitle: 'Top performing coins', icon: TrendingUp },
  losers: { title: 'Losers', subtitle: 'Worst performing coins', icon: TrendingDown },
};

const isAvailable = (period: MoverPeriod): period is AvailableMoverPeriod => period === '24h' || period === '7d';

/**
 * Gainers and Losers: one layout, two lists. Only the sort and the sign change, and neither screen is red:
 * green and red belong to the market moves in the table. Sorted on the device from the top 100 coins for now.
 */
export function MoversScreen({ kind }: { kind: MoverKind }) {
  const router = useRouter();
  const { colors } = useTheme();
  const feed = useMarketUniverse();
  const offline = useOffline(feed.error);
  const [period, setPeriod] = useState<AvailableMoverPeriod>('24h');
  const [shown, setShown] = useState(PAGE);
  const [refreshing, setRefreshing] = useState(false);
  const copy = COPY[kind];

  const movers = useMemo(() => rankMovers(feed.data, kind, period), [feed.data, kind, period]);
  const open = useCallback(
    (symbol: string) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      router.push(coinPath(symbol) as never);
    },
    [router],
  );

  const rows = useMemo(
    () =>
      movers.slice(0, shown).map((coin, index) =>
        toCoinRow(coin, {
          rank: index + 1,
          period,
          onOpen: open,
          trailing: { kind: 'volume', text: formatCompactUsd(coin.volume24h) },
        }),
      ),
    [movers, shown, period, open],
  );

  const choosePeriod = useCallback((next: MoverPeriod) => {
    if (!isAvailable(next)) return;
    setPeriod(next);
    setShown(PAGE);
  }, []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await feed.refetch();
    } finally {
      setRefreshing(false);
    }
  }, [feed]);

  const hasData = feed.data.length > 0;
  const failedWithNothing = feed.error !== null && feed.error !== undefined && !hasData && !feed.isLoading;

  return (
    <Screen
      testID={`${kind}-screen`}
      bottomInset={BOTTOM_INSET}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refresh}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
      header={<ScreenBar title={copy.title} subtitle={copy.subtitle} onBack={() => router.back()} />}
    >
      <View style={styles.stack}>
        <SegmentedControl
          testID="period"
          kind="radiogroup"
          accessibilityLabel="Period"
          segments={PERIODS}
          value={period}
          onChange={choosePeriod}
        />

        <FeedBanner
          error={feed.error}
          offline={offline}
          hasData={hasData}
          updatedAt={feed.updatedAt}
          onRetry={() => void refresh()}
        />

        {failedWithNothing ? null : (
          <CoinTable
            testID={`${kind}-table`}
            trailing="volume"
            changeLabel={period}
            accessibilityLabel={`${copy.title} over ${period === '24h' ? '24 hours' : '7 days'}`}
            rows={rows}
            loading={feed.isLoading}
            skeletonRows={8}
            empty={
              <EmptyState
                icon={copy.icon}
                title="Nothing to show yet"
                body="No data for this period yet. Try 24h."
                actionLabel={period === '24h' ? undefined : 'Show 24h'}
                onAction={period === '24h' ? undefined : () => choosePeriod('24h')}
              />
            }
            footer={
              movers.length > shown ? (
                <ShowMoreRow label="Show more" loading={false} onPress={() => setShown((count) => count + PAGE)} />
              ) : null
            }
          />
        )}

        {period !== '24h' && rows.length > 0 ? (
          <Text variant="caption" color="textSecondary">
            Volume is the last 24 hours.
          </Text>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: layout.stackGap },
});
