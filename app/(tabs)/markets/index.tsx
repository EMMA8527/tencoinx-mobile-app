import React, { useCallback, useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { LayoutGrid, Search, SearchX, Sparkles, Star, TrendingDown, TrendingUp } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useMarketPrefs } from '@/contexts/MarketPrefsContext';
import { useMarketGlobalStats, useMarketPages, useMarketUniverse } from '@/hooks/useMarketData';
import { useOffline } from '@/hooks/useOffline';
import { useWatchToggle } from '@/hooks/useWatchToggle';
import { layout, radii } from '@/constants/layout';
import { CryptoLogo } from '@/utils/crypto';
import { matchesQuery, mergeMarketCoins, rankMovers, type MarketCoin } from '@/utils/market';
import { Card } from '@/components/ui/Card';
import { CoinCard } from '@/components/ui/CoinCard';
import { CoinTable } from '@/components/ui/CoinTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { FilterChip } from '@/components/ui/FilterChip';
import { MarketStatCard } from '@/components/ui/MarketStatCard';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { ChipRow } from '@/components/market/ChipRow';
import { coinPath, toCoinRow } from '@/components/market/coinRow';
import { FeedBanner } from '@/components/market/FeedBanner';
import { SearchField } from '@/components/market/SearchField';
import { ShowMoreRow } from '@/components/market/ShowMoreRow';

/** Space under the content for the raised Pay button, which overhangs the tab bar. */
const BOTTOM_INSET = layout.payButtonRaise + 24;
const MOVER_SLOTS = [0, 1, 2] as const;

const byRank = (a: MarketCoin, b: MarketCoin): number =>
  (a.rank ?? Number.MAX_SAFE_INTEGER) - (b.rank ?? Number.MAX_SAFE_INTEGER);

export default function MarketsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const universe = useMarketUniverse();
  const pages = useMarketPages();
  const stats = useMarketGlobalStats();
  const { isWatched } = useMarketPrefs();
  const toggleWatch = useWatchToggle();

  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const error = pages.error ?? universe.error;
  const offline = useOffline(error);
  const hasData = pages.data.length > 0;
  const searching = query.trim() !== '';

  const open = useCallback(
    (symbol: string) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      router.push(coinPath(symbol) as never);
    },
    [router],
  );
  const go = useCallback((path: string) => router.push(path as never), [router]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.allSettled([pages.refetch(), universe.refetch()]);
    } finally {
      setRefreshing(false);
    }
  }, [pages, universe]);

  // Top gainers are sorted on the device from the top 100 for now (backend follow-up: sort across every coin)
  const topGainers = useMemo(
    () => rankMovers(universe.data, 'gainers', '24h').slice(0, MOVER_SLOTS.length),
    [universe.data],
  );

  // While searching, look through everything loaded: the first 100 by cap and any further pages
  const visible = useMemo(
    () =>
      searching
        ? mergeMarketCoins(pages.data, universe.data)
            .filter((coin) => matchesQuery(coin, query))
            .sort(byRank)
        : pages.data,
    [searching, query, pages.data, universe.data],
  );

  const rows = useMemo(
    () =>
      visible.map((coin) =>
        toCoinRow(coin, {
          rank: coin.rank,
          onOpen: open,
          trailing: {
            kind: 'watch',
            watched: isWatched(coin.symbol),
            onToggle: () => void toggleWatch(coin.symbol, coin.name),
          },
        }),
      ),
    [visible, open, isWatched, toggleWatch],
  );

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    setQuery('');
  }, []);

  const moversLoading = universe.isLoading;
  const failedWithNothing = error !== null && error !== undefined && !hasData && !pages.isLoading;

  return (
    <Screen
      testID="markets-screen"
      bottomInset={BOTTOM_INSET}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refresh}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
      header={
        <ScreenBar
          title="Markets"
          subtitle="Track the global crypto market"
          action={{
            icon: Search,
            accessibilityLabel: searchOpen ? 'Close search' : 'Search coins',
            selected: searchOpen,
            onPress: searchOpen ? closeSearch : () => setSearchOpen(true),
            testID: 'markets-search',
          }}
        />
      }
    >
      <View style={styles.stack}>
        <ChipRow accessibilityLabel="Market views">
          <FilterChip
            label="All coins"
            icon={LayoutGrid}
            selected
            onPress={() => undefined}
            testID="chip-all"
            accessibilityHint="Showing all coins"
          />
          <FilterChip
            label="Gainers"
            icon={TrendingUp}
            selected={false}
            onPress={() => go('/(tabs)/markets/gainers')}
            testID="chip-gainers"
            accessibilityLabel="Gainers, top performing coins"
          />
          <FilterChip
            label="Losers"
            icon={TrendingDown}
            selected={false}
            onPress={() => go('/(tabs)/markets/losers')}
            testID="chip-losers"
            accessibilityLabel="Losers, worst performing coins"
          />
          <FilterChip
            label="New"
            icon={Sparkles}
            selected={false}
            onPress={() => go('/(tabs)/markets/new')}
            testID="chip-new"
            accessibilityLabel="New listings"
          />
          <FilterChip
            label="Watchlist"
            icon={Star}
            selected={false}
            onPress={() => go('/(tabs)/markets/watchlist')}
            testID="chip-watchlist"
            accessibilityLabel="Your watchlist"
          />
        </ChipRow>

        {searchOpen ? (
          <SearchField
            value={query}
            onChangeText={setQuery}
            label="Search coins"
            autoFocus
            testID="markets-search-field"
          />
        ) : null}

        <FeedBanner
          error={error}
          offline={offline}
          hasData={hasData}
          updatedAt={Math.max(pages.updatedAt, universe.updatedAt)}
          onRetry={() => void refresh()}
        />

        {/* Market cap, 24h volume and BTC dominance have no backend source yet: the row is hidden rather than faked */}
        {stats !== null ? (
          <View style={styles.cardRow}>
            {stats.map((stat) => (
              <MarketStatCard key={stat.label} state="ready" {...stat} />
            ))}
          </View>
        ) : null}
      </View>

      {!searching && !failedWithNothing && (moversLoading || topGainers.length > 0) ? (
        <View style={styles.section}>
          <SectionHeader
            title="Top gainers"
            onViewAll={moversLoading ? undefined : () => go('/(tabs)/markets/gainers')}
            viewAllLabel="View all top gainers"
          />
          <View style={styles.cardRow}>
            {MOVER_SLOTS.map((slot) => {
              const coin = topGainers[slot];
              return (
                <View key={slot} style={styles.cardSlot}>
                  {moversLoading ? (
                    <MoverSkeleton />
                  ) : coin ? (
                    <CoinCard
                      variant="mover"
                      logoUri={coin.logo ?? CryptoLogo(coin.symbol)}
                      name={coin.name}
                      ticker={coin.symbol}
                      change={coin.change24h}
                      accessibilityLabel={`${coin.name}, up ${coin.change24h?.toFixed(2)} percent in 24 hours`}
                      onPress={() => open(coin.symbol)}
                      testID={`mover-${coin.symbol}`}
                    />
                  ) : null}
                </View>
              );
            })}
          </View>
        </View>
      ) : null}

      {failedWithNothing ? null : (
        <View style={styles.section}>
          <SectionHeader title={searching ? 'Search results' : 'All coins'} />
          <CoinTable
            testID="all-coins-table"
            trailing="watch"
            accessibilityLabel={searching ? 'Coins matching your search' : 'Coins by market cap'}
            rows={rows}
            loading={pages.isLoading}
            skeletonRows={6}
            empty={
              searching ? (
                <EmptyState
                  icon={SearchX}
                  title="No coins match this search"
                  body="Check the spelling, or try a ticker like BTC."
                  actionLabel="Clear search"
                  onAction={() => setQuery('')}
                />
              ) : (
                <EmptyState
                  icon={SearchX}
                  title="No prices to show yet"
                  body="Prices aren't available right now. Try again in a moment."
                  actionLabel="Refresh prices"
                  onAction={() => void refresh()}
                />
              )
            }
            footer={
              !searching && pages.hasMore ? (
                <ShowMoreRow label="Show more coins" loading={pages.isFetchingMore} onPress={pages.loadMore} />
              ) : null
            }
          />
        </View>
      )}
    </Screen>
  );
}

function MoverSkeleton() {
  return (
    <Card style={styles.skeletonCard} accessibilityLabel="Loading" accessibilityRole="progressbar">
      <View style={styles.skeletonTop}>
        <Skeleton width={layout.coinLogo} height={layout.coinLogo} radius={radii.full} />
        <View style={styles.skeletonNames}>
          <Skeleton width="100%" height={14} />
          <Skeleton width="60%" height={10} />
        </View>
      </View>
      <Skeleton width="70%" height={20} />
    </Card>
  );
}

const styles = StyleSheet.create({
  stack: { gap: layout.stackGap },
  section: { marginTop: layout.sectionGap - 8 },
  cardRow: { flexDirection: 'row', gap: layout.coinCardGap },
  cardSlot: { flex: 1, minWidth: 0 },
  skeletonCard: { padding: layout.cardPadding, gap: 8 },
  skeletonTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  skeletonNames: { flex: 1, gap: 4 },
});
