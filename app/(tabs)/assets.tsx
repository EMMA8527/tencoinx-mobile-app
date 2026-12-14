import React, { useCallback, useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { Search, SearchX, Wallet } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useApi, OVERVIEW_QUERY_KEY } from '@/contexts/ApiContext';
import { useMarketUniverse } from '@/hooks/useMarketData';
import { useOffline } from '@/hooks/useOffline';
import { layout } from '@/constants/layout';
import { CryptoLogo } from '@/utils/crypto';
import { formatClock } from '@/utils/market';
import { formatFiatAmount, formatUsdValue, portfolioChange24h } from '@/utils/portfolio';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { InfoLine } from '@/components/ui/InfoLine';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { ListSkeleton } from '@/components/ui/ListSkeleton';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { Text } from '@/components/ui/Text';
import { SearchField } from '@/components/market/SearchField';
import { AssetsHero } from '@/components/assets/AssetsHero';
import { HoldingRow } from '@/components/assets/HoldingRow';
import { TradeActionRow, useTradeActions } from '@/components/assets/TradeActionRow';
import {
  SEARCH_MIN_HOLDINGS,
  buildHoldings,
  countUnpriced,
  matchesHolding,
  type AssetHolding,
} from '@/components/assets/holdings';

/** Space under the content for the raised Pay button, which overhangs the tab bar. */
const BOTTOM_INSET = layout.payButtonRaise + 24;
const MASK = '••••';

const coinPath = (symbol: string): string =>
  `/crypto/coin-detail?symbol=${encodeURIComponent(symbol)}&coinId=${encodeURIComponent(symbol)}`;

export default function AssetsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { colors, balanceVisible, toggleBalanceVisible } = useTheme();
  const { overview, overviewLoading, overviewError, refetchOverview } = useApi();
  const market = useMarketUniverse();

  const hidden = !balanceVisible;
  const offline = useOffline(overviewError);
  const [refreshing, setRefreshing] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

  const { actions, run } = useTradeActions({ offline });

  const go = useCallback(
    (path: string) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      router.push(path as never);
    },
    [router],
  );

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.allSettled([refetchOverview(), market.refetch()]);
    } finally {
      setRefreshing(false);
    }
  }, [refetchOverview, market]);

  const holdings = useMemo(
    () => buildHoldings(overview?.crypto?.assets ?? [], market.data),
    [overview?.crypto?.assets, market.data],
  );
  const visible = useMemo(() => holdings.filter((holding) => matchesHolding(holding, query)), [holdings, query]);
  const unpricedCount = countUnpriced(holdings);

  const totalUsd = overview?.total?.balanceInUsd == null ? null : Number(overview.total.balanceInUsd);
  const cryptoUsd = overview?.crypto?.balanceInUsd == null ? null : Number(overview.crypto.balanceInUsd);
  const change24h = useMemo(
    () =>
      totalUsd === null
        ? null
        : portfolioChange24h(
            holdings.flatMap((holding: AssetHolding) =>
              holding.valueUsd === null ? [] : [{ valueUsd: holding.valueUsd, change24h: holding.change24h }],
            ),
            totalUsd,
          ),
    [holdings, totalUsd],
  );

  const wallet = overview?.wallet ?? null;
  const fiatDisplay = wallet ? formatFiatAmount(wallet.balance, wallet.symbol) : null;
  const fiatUsd = wallet?.balanceInUsd == null ? null : formatUsdValue(Number(wallet.balanceInUsd));

  // When each state shows: nothing cached yet, a failed refresh over cached figures, or a failure with nothing to show
  const pending = overviewLoading && !overview;
  const failed = overviewError !== null && !offline;
  const failedWithNothing = !overview && !pending;
  const savedAt = (queryClient.getQueryState(OVERVIEW_QUERY_KEY)?.dataUpdatedAt ?? 0) || null;
  const searchAvailable = holdings.length >= SEARCH_MIN_HOLDINGS;

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    setQuery('');
  }, []);

  return (
    <Screen
      testID="assets-screen"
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
          title="Assets"
          subtitle="Your wallets and coins"
          action={
            searchAvailable
              ? {
                  icon: Search,
                  accessibilityLabel: searchOpen ? 'Close search' : 'Search coins',
                  selected: searchOpen,
                  onPress: searchOpen ? closeSearch : () => setSearchOpen(true),
                  testID: 'assets-search',
                }
              : undefined
          }
        />
      }
    >
      <View style={styles.stack}>
        {offline ? (
          <ErrorBanner
            tone="offline"
            message={overview ? "You're offline. Balances may be out of date." : "You're offline. Reconnect to see your balances."}
          />
        ) : null}
        {failed ? (
          <ErrorBanner
            message={
              overview
                ? `Couldn't refresh your balances. Showing figures from ${savedAt ? formatClock(savedAt) : 'earlier'}.`
                : "Couldn't load your balances. Check your connection, then try again."
            }
            onRetry={() => void refetchOverview()}
          />
        ) : null}

        {failedWithNothing ? null : (
          <AssetsHero
            loading={pending}
            totalUsd={totalUsd}
            change24h={change24h}
            unpricedCount={unpricedCount}
            hidden={hidden}
            onToggleHidden={toggleBalanceVisible}
          />
        )}

        <TradeActionRow actions={actions} run={run} />

        {searchOpen && searchAvailable ? (
          <SearchField value={query} onChangeText={setQuery} label="Search coins" autoFocus testID="assets-search-field" />
        ) : null}

        {failedWithNothing ? null : (
          <>
            {pending || wallet ? (
              <View>
                <ListGroup header="Fiat wallet">
                  {pending || !wallet ? (
                    <ListSkeleton rows={1} grouped={false} />
                  ) : (
                    <ListRow
                      testID="fiat-wallet"
                      icon={Wallet}
                      title={`${wallet.currency} wallet`}
                      value={hidden ? MASK : (fiatDisplay ?? '–')}
                      subValue={fiatUsd && !hidden ? `≈ ${fiatUsd}` : undefined}
                      onPress={() => go('/(tabs)/pay')}
                      accessibilityLabel={
                        hidden
                          ? `${wallet.currency} wallet, balance hidden`
                          : `${wallet.currency} wallet, ${fiatDisplay ?? 'balance unavailable'}${fiatUsd ? `, about ${fiatUsd}` : ''}. Opens Pay.`
                      }
                    />
                  )}
                </ListGroup>
              </View>
            ) : null}

            <View style={styles.cryptoHeader}>
              <Text variant="bodyStrong" color="textSecondary" accessibilityRole="header">
                Crypto
              </Text>
              {!pending && cryptoUsd !== null ? (
                <Text variant="bodyStrong" color="primaryLight" tabular>
                  {hidden ? MASK : formatUsdValue(cryptoUsd)}
                </Text>
              ) : null}
            </View>

            {pending ? (
              <ListSkeleton rows={3} />
            ) : holdings.length === 0 ? (
              <Card>
                <EmptyState
                  icon={Wallet}
                  title="No crypto yet"
                  body="Buy crypto with your naira balance, or receive it from another wallet."
                  actionLabel="Buy crypto"
                  onAction={() => run('buy')}
                />
              </Card>
            ) : visible.length === 0 ? (
              <Card>
                <EmptyState
                  icon={SearchX}
                  title="No coins match"
                  body="Check the spelling, or search by ticker."
                  actionLabel="Clear search"
                  onAction={() => setQuery('')}
                />
              </Card>
            ) : (
              <>
                {market.error && !offline ? (
                  <InfoLine text="24h changes aren't available right now. Pull down to try again." />
                ) : null}
                <ListGroup separatorInset={layout.cardPadding + 32 + 12} testID="crypto-list">
                  {visible.map((holding) => (
                    <HoldingRow
                      key={holding.symbol}
                      holding={holding}
                      logoUri={CryptoLogo(holding.symbol)}
                      hidden={hidden}
                      onPress={() => go(coinPath(holding.symbol))}
                    />
                  ))}
                </ListGroup>
              </>
            )}
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: layout.stackGap },
  cryptoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginTop: 6,
  },
});
