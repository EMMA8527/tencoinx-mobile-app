import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { SearchX } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useApi } from '@/contexts/ApiContext';
import { useCryptoApi } from '@/contexts/app/CryptoApiContext';
import { useMarketPrefs } from '@/contexts/MarketPrefsContext';
import { useOffline } from '@/hooks/useOffline';
import { useWatchToggle } from '@/hooks/useWatchToggle';
import { layout } from '@/constants/layout';
import { CryptoLogo } from '@/utils/crypto';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { InfoLine } from '@/components/ui/InfoLine';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { TradeActionRow, useTradeActions } from '@/components/assets/TradeActionRow';
import { ActivitySection } from '@/components/crypto/coin/ActivitySection';
import { CoinHero, CoinHeroSkeleton } from '@/components/crypto/coin/CoinHero';
import { FactsSection } from '@/components/crypto/coin/FactsSection';
import { HoldingSection, type CoinHolding } from '@/components/crypto/coin/HoldingSection';
import type { CoinActivity } from '@/components/crypto/coin/coinData';
import { useCoinActivity, useCoinSnapshot } from '@/components/crypto/coin/hooks';
import { findWalletAsset, isUnpriced, networkHoldings, stripTestPrefix } from '@/components/assets/holdings';
import { Skeleton } from '@/components/ui/Skeleton';
import { ListSkeleton } from '@/components/ui/ListSkeleton';

/**
 * One coin. Opened as `?symbol=BTC&coinId=BTC` from Home's market cards and the Markets lists, and as `?assetId=BTC`
 * from Home's wallet cards. Any of the three names the coin; `coinId` wins, then `symbol`, then `assetId`.
 */
export default function CoinDetailScreen() {
  const router = useRouter();
  const { colors, balanceVisible } = useTheme();
  const { coinId, symbol, assetId } = useLocalSearchParams<{ coinId?: string; symbol?: string; assetId?: string }>();
  const target = (coinId || symbol || assetId || '').trim();

  const { overview, overviewError, refetchOverview } = useApi();
  const { withdrawableAssetsData } = useCryptoApi();
  const { recordCoinView, isWatched } = useMarketPrefs();
  const toggleWatch = useWatchToggle();

  const snapshot = useCoinSnapshot(target);
  const { coin } = snapshot;
  const asset = useMemo(
    () => findWalletAsset(overview?.crypto?.assets ?? [], coin?.symbol ?? target),
    [overview?.crypto?.assets, coin?.symbol, target],
  );
  const activity = useCoinActivity(asset?.tokenSymbol ?? coin?.symbol ?? null);

  const offline = useOffline(snapshot.error ?? overviewError ?? activity.error);
  const [refreshing, setRefreshing] = useState(false);

  // Opening a coin adds it to Recently viewed on the Watchlist screen (kept on the device)
  const viewedSymbol = coin?.symbol;
  useEffect(() => {
    if (viewedSymbol) recordCoinView(viewedSymbol);
  }, [viewedSymbol, recordCoinView]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.allSettled([snapshot.refetch(), refetchOverview(), activity.refetch()]);
    } finally {
      setRefreshing(false);
    }
  }, [snapshot, refetchOverview, activity]);

  const goBack = useCallback(() => (router.canGoBack() ? router.back() : router.replace('/(tabs)')), [router]);

  const name = coin?.name ?? asset?.tokenName ?? (target.toUpperCase() || 'Coin');
  const ticker = coin?.symbol ?? (asset ? stripTestPrefix(asset.tokenSymbol) : target.toUpperCase());
  const holdsKnown = overview !== null;
  const { actions, run } = useTradeActions({
    coin: { symbol: ticker, name },
    holds: holdsKnown ? asset !== null : null,
    offline,
  });

  const holding: CoinHolding | null = asset
    ? {
        quantity: asset.balance,
        // The server values a coin it cannot price at 0: that is "no price yet", not $0.00
        valueUsd: isUnpriced(Number(asset.balance), Number(asset.balanceInUsd), coin?.price ?? null)
          ? null
          : Number(asset.balanceInUsd),
      }
    : null;

  const openActivity = useCallback(
    (item: CoinActivity) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      router.push({ pathname: '/transaction/crypto-transaction-detail', params: item.params } as never);
    },
    [router],
  );

  // ---- States before the coin screen itself ----

  const awaitingCoin = snapshot.isLoading && coin === null;
  const unknown = !awaitingCoin && coin === null && asset === null;
  const lookupFailed = unknown && snapshot.error !== null && snapshot.error !== undefined;

  const refreshControl = (
    <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} colors={[colors.primary]} />
  );

  if (awaitingCoin || unknown) {
    return (
      <Screen testID="coin-detail-screen" refreshControl={refreshControl} header={<ScreenBar title="Coin" onBack={goBack} />}>
        <View style={styles.stack}>
          {awaitingCoin ? (
            <>
              <CoinHeroSkeleton />
              <Skeleton height={layout.tileHeight} />
              <ListSkeleton rows={4} variant="list" />
            </>
          ) : lookupFailed ? (
            <ErrorBanner
              tone={offline ? 'offline' : 'error'}
              message={
                offline
                  ? "You're offline. Reconnect to see this coin."
                  : "Couldn't load this coin. Check your connection, then try again."
              }
              onRetry={() => void snapshot.refetch()}
            />
          ) : (
            <Card testID="coin-unknown">
              <EmptyState
                icon={SearchX}
                title="We can't find that coin"
                body="It may no longer be listed, or the link is out of date."
                actionLabel="Browse markets"
                onAction={() => router.replace('/(tabs)/markets' as never)}
              />
            </Card>
          )}
        </View>
      </Screen>
    );
  }

  const partial = snapshot.error !== null && snapshot.error !== undefined && coin === null && !offline;
  const hidden = !balanceVisible;

  return (
    <Screen
      testID="coin-detail-screen"
      refreshControl={refreshControl}
      header={<ScreenBar title="Coin" onBack={goBack} />}
    >
      <View style={styles.stack}>
        {offline ? <ErrorBanner tone="offline" message="You're offline. Prices and balances may be out of date." /> : null}
        {partial ? (
          <ErrorBanner message="Couldn't load the market price. Your holding is shown below." onRetry={() => void snapshot.refetch()} />
        ) : null}

        <CoinHero
          name={name}
          symbol={ticker}
          logoUri={coin?.logo ?? CryptoLogo(ticker)}
          rank={coin?.rank ?? null}
          price={coin?.price ?? null}
          change24h={coin?.change24h ?? null}
          watched={isWatched(ticker)}
          onToggleWatch={() => void toggleWatch(ticker, name)}
        />

        <TradeActionRow actions={actions} run={run} testIDPrefix="coin-action" />
      </View>

      {/* With no balances loaded and a failed request, whether the coin is held is unknown: say nothing rather than "you hold none" */}
      {holdsKnown || !overviewError ? (
        <View style={styles.section}>
          <HoldingSection
            coinName={name}
            symbol={ticker}
            holding={holding}
            loading={!holdsKnown}
            networks={networkHoldings(withdrawableAssetsData, asset?.tokenSymbol ?? ticker)}
            hidden={hidden}
            onBuy={() => run('buy')}
          />
        </View>
      ) : null}

      {coin ? (
        <View style={styles.section}>
          <FactsSection coin={coin} />
        </View>
      ) : null}

      {asset !== null || activity.isLoading || activity.items.length > 0 || activity.error ? (
        <View style={styles.section}>
          <ActivitySection
            symbol={ticker}
            items={activity.items}
            loading={activity.isLoading}
            error={activity.error}
            offline={offline}
            onRetry={() => void activity.refetch()}
            onOpen={openActivity}
            onViewAll={() => router.push('/transaction/transactions' as never)}
          />
        </View>
      ) : null}

      <View style={styles.section}>
        <InfoLine tone="warning" text="Crypto prices change quickly. Only invest what you can afford to lose." />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: layout.stackGap },
  section: { marginTop: layout.sectionGap - 8 },
});
