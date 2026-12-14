import React, { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshControl, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import { ArrowRightLeft, Download, Minus, Plus, Send, Shield, Wallet, Wrench } from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";
import { useApi } from "@/contexts/ApiContext";
import { useRemoteConfig } from "@/contexts/RemoteConfigContext";
import { useNotifications } from "@/contexts/NotificationContext";
import { useOffline } from "@/hooks/useOffline";
import { useToast } from "@/hooks/useToast";
import { formatUserName } from "@/utils";
import { CryptoLogo } from "@/utils/crypto";
import {
  formatCoinPrice,
  formatFiatAmount,
  formatHolding,
  formatUsdValue,
  holdingsChange24h,
  portfolioChange24h,
  readTickerChanges,
  type Holding,
  type TickerChanges,
} from "@/utils/portfolio";
import { formatTablePrice } from "@/utils/market";
import { layout } from "@/constants/layout";
import { ActionTile } from "@/components/ui/ActionTile";
import { Card } from "@/components/ui/Card";
import { CoinCard } from "@/components/ui/CoinCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { NoticeCard } from "@/components/ui/NoticeCard";
import { Screen } from "@/components/ui/Screen";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { Text } from "@/components/ui/Text";
import { TransactionShortcuts, type TransactionShortcut } from "@/components/ui/TransactionShortcuts";
import { assetValueUsd } from "@/components/assets/holdings";
import { HeroBalanceCard } from "@/components/home/HeroBalanceCard";
import { HomeHeader, type KycState } from "@/components/home/HomeHeader";
import { PromoCard } from "@/components/home/PromoCard";
import { VerificationReminderModal } from "@/components/home/VerificationReminderModal";

/** Space under the content for the raised Pay button, which overhangs the tab bar. */
const BOTTOM_INSET = layout.payButtonRaise + 24;
/** Coin cards per row on Home: three equal cards, no horizontal scroll. */
const CARDS_PER_ROW = 3;
const CARD_SLOTS = [0, 1, 2] as const;

interface MarketTickerRow {
  symbol?: string;
  baseCoin?: string;
  name?: string;
  logo?: string;
  price?: unknown;
  formattedPrice?: string;
  change24h?: unknown;
  percent_change_24h?: unknown;
  percent_change_1h?: unknown;
  percent_change_7d?: unknown;
}

type ActionKey = "buy" | "sell" | "send" | "receive" | "convert";

export default function HomeScreen() {
  const router = useRouter();
  const { colors, balanceVisible, toggleBalanceVisible, toggleTheme } = useTheme();
  const { userProfile, isVerified, verification, isAuthenticated, isLoading: appLoading } = useAuth();
  const { overview, overviewLoading, overviewError, refetchOverview, marketData, marketLoading, marketRefetch } =
    useApi();
  const { platformStatus } = useRemoteConfig();
  const { unreadCount } = useNotifications();

  const hidden = !balanceVisible;
  const offline = useOffline(overviewError);
  const [refreshing, setRefreshing] = useState(false);
  const [showVerificationReminder, setShowVerificationReminder] = useState(false);

  const kyc: KycState = isVerified ? "verified" : verification?.status === "pending" ? "pending" : "unverified";
  // D-013: the header shows the full name, with the @username under it. The backend still sends first and last
  // names until the full-name change lands; formatUserName joins them.
  const fullName = formatUserName(userProfile) || userProfile?.username || "TenCoinX user";
  const username = userProfile?.username?.trim() || null;

  // Verification prompt: members who have not submitted anything yet; not while a review is running
  useEffect(() => {
    if (kyc !== "unverified") {
      setShowVerificationReminder(false);
      return undefined;
    }
    const timer = setTimeout(() => setShowVerificationReminder(true), 500);
    return () => clearTimeout(timer);
  }, [kyc]);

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
      await Promise.allSettled([refetchOverview(), marketRefetch()]);
    } finally {
      setRefreshing(false);
    }
  }, [refetchOverview, marketRefetch]);

  // ---- Data, all from what the home screen already fetched -------------------------------------------------------

  const tickers = useMemo(() => {
    const bySymbol = new Map<string, { row: MarketTickerRow; changes: TickerChanges | null }>();
    for (const row of (Array.isArray(marketData) ? marketData : []) as MarketTickerRow[]) {
      const entry = { row, changes: readTickerChanges(row) };
      for (const key of [row.symbol, row.baseCoin]) {
        if (key && !bySymbol.has(key.toUpperCase())) bySymbol.set(key.toUpperCase(), entry);
      }
    }
    return bySymbol;
  }, [marketData]);

  const marketCoins = useMemo(
    () => (Array.isArray(marketData) ? (marketData as MarketTickerRow[]).slice(0, CARDS_PER_ROW) : []),
    [marketData],
  );

  const assets = overview?.crypto?.assets;
  const walletAssets = useMemo(() => assets ?? [], [assets]);

  // Wallet tokens can carry a leading "R" on test networks; the ticker list does not
  const tickerFor = useCallback(
    (tokenSymbol: string): TickerChanges | null => {
      const key = tokenSymbol.toUpperCase();
      return (tickers.get(key) ?? tickers.get(key.replace(/^R/, "")))?.changes ?? null;
    },
    [tickers],
  );

  const holdings: Holding[] = useMemo(
    () =>
      walletAssets.flatMap((asset) => {
        const changes = tickerFor(asset.tokenSymbol);
        const valueUsd = assetValueUsd(asset, changes?.price ?? null);
        return valueUsd === null ? [] : [{ valueUsd, change24h: changes?.change24h ?? null }];
      }),
    [walletAssets, tickerFor],
  );
  // Coins with no price are in no total: they are counted, so the card can say so
  const unpricedCount = walletAssets.length - holdings.length;

  const totalUsd = overview?.total?.balanceInUsd == null ? null : Number(overview.total.balanceInUsd);
  // The fiat wallet in its own currency (₦71,000.00), formatted from the balance string, with its dollar value beside it
  const fiatDisplay = useMemo(
    () => (overview?.wallet ? formatFiatAmount(overview.wallet.balance, overview.wallet.symbol) : null),
    [overview?.wallet],
  );
  const cryptoUsd = overview ? Number(overview.crypto?.balanceInUsd) || 0 : null;
  const fiatUsd = overview?.wallet?.balanceInUsd == null ? null : Number(overview.wallet.balanceInUsd);

  const totalChange24h = useMemo(
    () => (totalUsd === null ? null : portfolioChange24h(holdings, totalUsd)),
    [holdings, totalUsd],
  );
  const cryptoChange24h = useMemo(() => holdingsChange24h(holdings), [holdings]);

  // The API has no portfolio history yet (see report); an empty series draws the flat placeholder line.
  const heroSeries = useMemo<number[]>(() => [], []);

  // ---- Actions ----------------------------------------------------------------------------------------------------

  const toast = useToast();

  const actions = useMemo(() => {
    const maintenance = platformStatus.maintenanceMode;
    const reason = (blocked: string | null): string | null => {
      if (offline) return "You're offline. Reconnect to use this.";
      if (maintenance) return "TenCoinX is under maintenance. This will be back shortly.";
      return blocked;
    };
    const tiles: { key: ActionKey; icon: typeof Plus; label: string; path: string; blocked: string | null }[] = [
      {
        key: "buy",
        icon: Plus,
        label: "Buy",
        path: "/crypto/buy",
        blocked: platformStatus.tradingEnabled ? null : "Buying is paused right now. Try again later.",
      },
      {
        key: "sell",
        icon: Minus,
        label: "Sell",
        path: "/crypto/sell",
        blocked: platformStatus.tradingEnabled ? null : "Selling is paused right now. Try again later.",
      },
      {
        key: "send",
        icon: Send,
        label: "Send",
        path: "/crypto/send",
        blocked: platformStatus.cryptoWithdrawalsEnabled ? null : "Crypto sends are paused right now. Try again later.",
      },
      {
        key: "receive",
        icon: Download,
        label: "Receive",
        path: "/crypto/receive",
        blocked: platformStatus.cryptoDepositsEnabled ? null : "Crypto deposits are paused right now. Try again later.",
      },
      // Convert is needed for launch (D-014); until the flow exists the screen says it is coming soon
      { key: "convert", icon: ArrowRightLeft, label: "Convert", path: "/crypto/convert", blocked: null },
    ];
    return tiles.map((tile) => ({ ...tile, reason: reason(tile.blocked) }));
  }, [offline, platformStatus]);

  const openTransactions = useCallback(
    (status: TransactionShortcut) =>
      go(status === "all" ? "/transaction/transactions" : `/transaction/transactions?status=${status}`),
    [go],
  );

  // ---- Render -----------------------------------------------------------------------------------------------------

  if (appLoading || !isAuthenticated) {
    return <Screen scroll={false}>{null}</Screen>;
  }

  const overviewFailed = overviewError !== null && !offline;
  const overviewPending = overviewLoading && !overview;

  return (
    <Screen
      testID="home-screen"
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
        <HomeHeader
          fullName={fullName}
          username={username}
          kyc={kyc}
          unreadCount={unreadCount}
          onOpenProfile={() => go("/profile")}
          onOpenKyc={() => go("/kyc-verification/verification")}
          onToggleTheme={toggleTheme}
          onOpenNotifications={() => go("/notifications")}
        />
      }
    >
      <View style={styles.stack}>
        {offline ? <ErrorBanner tone="offline" message="You're offline. Balances may be out of date." /> : null}
        {overviewFailed ? (
          <ErrorBanner
            message={
              overview
                ? "Couldn't refresh your balances. Showing the last saved figures."
                : "Couldn't load your balances. Check your connection and try again."
            }
            onRetry={() => void refetchOverview()}
          />
        ) : null}
        {platformStatus.maintenanceMode ? (
          <NoticeCard
            icon={Wrench}
            title="Maintenance mode"
            body={
              platformStatus.maintenanceMessage || "TenCoinX is under maintenance. Some features may be unavailable."
            }
          />
        ) : null}

        <HeroBalanceCard
          loading={overviewPending}
          totalUsd={totalUsd}
          cryptoUsd={cryptoUsd}
          fiatDisplay={fiatDisplay}
          fiatUsd={fiatUsd}
          unpricedCount={unpricedCount}
          totalChange24h={totalChange24h}
          cryptoChange24h={cryptoChange24h}
          series={heroSeries}
          hidden={hidden}
          onToggleHidden={toggleBalanceVisible}
          onOpenPortfolio={() => go("/(tabs)/assets")}
        />

        <View style={styles.tiles}>
          {actions.map((action) => (
            <ActionTile
              key={action.key}
              testID={`action-${action.key}`}
              icon={action.icon}
              label={action.label}
              disabled={action.reason !== null}
              onPress={() => (action.reason !== null ? toast(action.reason) : go(action.path))}
            />
          ))}
        </View>

        <NoticeCard
          icon={Shield}
          title="Security notice"
          body="Never share your PIN or OTP. TenCoinX will never ask for your password or private keys."
          onPress={() => go("/security-safety")}
        />
      </View>

      <View style={styles.section}>
        <SectionHeader
          title="Market"
          live
          onViewAll={() => go("/(tabs)/markets")}
          viewAllLabel="View all market prices"
        />
        {marketLoading && marketCoins.length === 0 ? (
          <CardRow>
            {CARD_SLOTS.map((i) => (
              <CoinCardSkeleton key={i} variant="market" />
            ))}
          </CardRow>
        ) : marketCoins.length === 0 ? (
          <Card style={styles.note}>
            <Text variant="caption" color="textSecondary">
              {"Prices aren't available right now. Pull down to refresh."}
            </Text>
          </Card>
        ) : (
          <CardRow>
            {marketCoins.map((coin) => {
              const symbol = coin.baseCoin || coin.symbol || "";
              const changes = readTickerChanges(coin);
              return (
                <CoinCard
                  key={coin.symbol ?? symbol}
                  variant="market"
                  logoUri={coin.logo || CryptoLogo(symbol)}
                  name={coin.name ?? symbol}
                  ticker={symbol}
                  price={changes ? formatTablePrice(changes.price) : coin.formattedPrice || "—"}
                  change={changes?.change24h ?? null}
                  accessibilityLabel={`${coin.name ?? symbol}, ${changes ? formatCoinPrice(changes.price) : "price unavailable"}`}
                  onPress={() =>
                    go(
                      `/crypto/coin-detail?symbol=${encodeURIComponent(coin.symbol ?? symbol)}&coinId=${encodeURIComponent(symbol)}`,
                    )
                  }
                />
              );
            })}
          </CardRow>
        )}
      </View>

      <View style={styles.section}>
        <SectionHeader title="My wallet" onViewAll={() => go("/(tabs)/assets")} viewAllLabel="View all wallets" />
        {overviewPending ? (
          <CardRow>
            {CARD_SLOTS.map((i) => (
              <CoinCardSkeleton key={i} variant="wallet" />
            ))}
          </CardRow>
        ) : walletAssets.length === 0 ? (
          <Card>
            <EmptyState
              icon={Wallet}
              title="No crypto yet"
              body="Buy or receive crypto and it shows up here."
              actionLabel="Buy crypto"
              onAction={() => go("/crypto/buy")}
            />
          </Card>
        ) : (
          <CardRow>
            {walletAssets.slice(0, CARDS_PER_ROW).map((asset) => {
              const changes = tickerFor(asset.tokenSymbol);
              const valueUsd = assetValueUsd(asset, changes?.price ?? null);
              const value = valueUsd === null ? "No price yet" : formatUsdValue(valueUsd);
              return (
                <CoinCard
                  key={asset.tokenSymbol}
                  variant="wallet"
                  logoUri={CryptoLogo(asset.tokenSymbol)}
                  name={asset.tokenName}
                  ticker={asset.tokenSymbol}
                  holding={formatHolding(asset.balance)}
                  fiatValue={value}
                  hidden={hidden}
                  change={changes?.change24h ?? null}
                  accessibilityLabel={
                    hidden
                      ? `${asset.tokenName} wallet, balance hidden`
                      : `${asset.tokenName} wallet, ${formatHolding(asset.balance)} ${asset.tokenSymbol}, ${valueUsd === null ? "no price yet" : `worth ${value}`}`
                  }
                  onPress={() => go(`/crypto/coin-detail?assetId=${encodeURIComponent(asset.tokenSymbol)}`)}
                />
              );
            })}
          </CardRow>
        )}
      </View>

      <View style={styles.promo}>
        <PromoCard onPress={() => go("/(tabs)/markets")} />
      </View>

      <View style={styles.section}>
        <SectionHeader
          title="Transactions"
          onViewAll={() => openTransactions("all")}
          viewAllLabel="View all transactions"
        />
        {/* No counts: the backend has no per-status totals yet, and a badge must never guess */}
        <TransactionShortcuts onSelect={openTransactions} />
      </View>

      <VerificationReminderModal
        visible={showVerificationReminder}
        onDismiss={() => setShowVerificationReminder(false)}
        onVerify={() => {
          setShowVerificationReminder(false);
          go("/kyc-verification/verification");
        }}
      />
    </Screen>
  );
}

/** Three equal slots; an unused slot stays empty so one or two cards keep the same width. */
function CardRow({ children }: { children: React.ReactNode }) {
  const cards = React.Children.toArray(children);
  return (
    <View style={styles.cardRow}>
      {CARD_SLOTS.map((slot) => (
        <View key={slot} style={styles.cardSlot}>
          {cards[slot] ?? null}
        </View>
      ))}
    </View>
  );
}

function CoinCardSkeleton({ variant }: { variant: "market" | "wallet" }) {
  return (
    <Card style={styles.skeletonCard} accessibilityLabel="Loading" accessibilityRole="progressbar">
      <View style={styles.skeletonTop}>
        <Skeleton width={28} height={28} radius={14} />
        <View style={styles.skeletonNames}>
          <Skeleton width="100%" height={16} />
          <Skeleton width="60%" height={12} />
        </View>
      </View>
      <Skeleton width="85%" height={20} />
      {variant === "wallet" ? <Skeleton width="60%" height={18} /> : null}
      <Skeleton width="55%" height={18} radius={9} />
      {variant === "market" ? <Skeleton width="100%" height={22} style={styles.skeletonSpark} /> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  stack: { gap: layout.stackGap },
  tiles: { flexDirection: "row", gap: layout.rowGap },
  section: { marginTop: layout.sectionGap - 8 },
  promo: { marginTop: layout.sectionGap - 8 },
  note: { paddingVertical: 14, paddingHorizontal: 16 },
  cardRow: { flexDirection: "row", gap: layout.coinCardGap },
  cardSlot: { flex: 1, minWidth: 0 },
  skeletonCard: { paddingHorizontal: 10, paddingVertical: 12, gap: 6 },
  skeletonTop: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 },
  skeletonNames: { flex: 1, gap: 4 },
  skeletonSpark: { marginTop: 2 },
});
