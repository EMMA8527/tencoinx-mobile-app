import React, {
  useCallback,
  useMemo,
  useRef,
  useEffect,
  useState,
} from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  Modal,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Image } from "expo-image";
import {
  Eye,
  EyeOff,
  Bell,
  Send,
  Download,
  Plus,
  Minus,
  ArrowRightLeft,
  ChevronRight,
  Shield,
  CheckCircle2,
  User,
  Sun,
  Moon,
  FileText,
  CheckCircle,
  Clock,
  XCircle,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";
import { formatUserName } from "@/utils";
import { useApi } from "@/contexts/ApiContext";
import { useRemoteConfig } from "@/contexts/RemoteConfigContext";
import { useNotifications } from "@/contexts/NotificationContext";
import { Wrench } from "lucide-react-native";
import { indexTabHomeStyles } from "@/styles/home/index-tab.styles";
import { MockTransaction, statusConfig, TxStatus } from "@/types/general";
import { CryptoWalletAsset } from "@/types/crypto";
import { CryptoLogo } from "@/utils/crypto";
import CryptoTransactions from "@/components/crypto/crypto-transactions";
import { CryptoTransactionResponseItem, DEFAULT_TRANSACTION_ANALYTICS } from "@/types/transactions.types";
import MiniChart from "@/components/crypto/MiniChart";
import { useCryptoApi } from "@/contexts/app/CryptoApiContext";

export default function HomeScreen() {

  const {
    colors,
    mode,
    balanceVisible,
    toggleBalanceVisible,
    currency,
    formatUsd,
    toggleTheme,
  } = useTheme();

  const {
    getToken,
    userProfile,
    isVerified,
    isAuthenticated,
    isLoading: appLoading,
  } = useAuth();

  const [showVerificationReminder, setShowVerificationReminder] = useState<boolean>(false);
  const { overview, marketData, refetchOverview } = useApi();

  const walletAssets: CryptoWalletAsset[] = overview?.crypto?.assets ?? [];
  const cryptoBalanceInUsd = Number(overview?.crypto?.balanceInUsd) || 0;
  const fiatBalanceInUsd = Number(overview?.wallet?.balanceInUsd) || 0;
  const totalPortfolioUsd = Number(overview?.total?.balanceInUsd) || 0;

  const marketCoins = useMemo(() => (Array.isArray(marketData) ? marketData.slice(0, 7) : []), [marketData]);

  const { platformStatus } = useRemoteConfig();

  const { unreadCount } = useNotifications();
  const { cryptoTransactionsQuery } = useCryptoApi();
  const [cryptoTransactionData, setCryptoTransactionData] = useState<CryptoTransactionResponseItem[]>([]);
  const [cryptoTransactionLoading, setCryptoTransactionLoading] = useState<boolean>(false);

  const fetchCryptoTransactions = useCallback(async () => {
    setCryptoTransactionLoading(true);
    try {
      const res = await cryptoTransactionsQuery();
      setCryptoTransactionData(res?.items || []);
    } catch (e) {
      console.error("Failed to fetch crypto transactions:", e);
    } finally {
      setCryptoTransactionLoading(false);
    }
  }, [cryptoTransactionsQuery]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchCryptoTransactions();
    }
  }, [isAuthenticated, fetchCryptoTransactions]);

  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await Promise.allSettled([
        refetchOverview?.(),
        fetchCryptoTransactions(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [refetchOverview, fetchCryptoTransactions]);

  const insets = useSafeAreaInsets();
  const router = useRouter();

  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!isVerified) {
      const timer = setTimeout(() => setShowVerificationReminder(true), 500);
      return () => clearTimeout(timer);
    }
    setShowVerificationReminder(false);
    return undefined;
  }, [isVerified]);

  useEffect(() => {
    if (unreadCount > 0) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ]),
      ).start();
    }
  }, [unreadCount, pulseAnim]);

  const handleNav = useCallback(
    (path: string) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      router.push(path as any);
    },
    [router],
  );

  const actions = useMemo(
    () => [
      { key: "buy", icon: Plus, label: "Buy", path: "/crypto/buy" },
      { key: "sell", icon: Minus, label: "Sell", path: "/crypto/sell" },
      { key: "send", icon: Send, label: "Send", path: "/crypto/send" },
      { key: "receive", icon: Download, label: "Receive", path: "/crypto/receive" },
      {
        key: "convert",
        icon: ArrowRightLeft,
        label: "Convert",
        path: "#",
        // path: "/crypto/convert",
      },
    ],
    [],
  );

  const formatLocal = useCallback(
    (amount: number): string => {
      return `${currency.symbol}${Math.abs(amount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    },
    [currency],
  );

  const getStatusColor = useCallback(
    (status: TxStatus): string => {
      const key = statusConfig[status].color;
      return (colors as any)[key] || colors.textMuted;
    },
    [colors],
  );

  const handleViewReceipt = useCallback(
    (tx: MockTransaction) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      router.push({
        pathname: "/pay/fiat-receipt" as any,
        params: {
          txId: tx.reference,
          type:
            tx.type === "request"
              ? "deposit"
              : tx.type === "receive"
                ? "deposit"
                : tx.type === "card_fund"
                  ? "withdraw"
                  : tx.type,
          title: tx.title,
          amount: Math.abs(tx.amountLocal).toString(),
          status: tx.status,
          date: tx.date,
          method: tx.method,
          sub: tx.sub,
        },
      });
    },
    [router],
  );

  // Handle Crypto transaction details press (dedicated crypto details screen)
  const handleCryptoDetailPress = useCallback(
    (tx: CryptoTransactionResponseItem) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      router.push({
        pathname: '/transaction/crypto-transaction-detail' as any,
        params: {
          id: tx.id,
          refId: tx.refId || tx.reference || tx.id,
          txHash: tx.txHash || tx.hash,
          fromAddress: tx.fromAddress || undefined,
          toAddress: tx.toAddress || undefined,
          tokenSymbol: tx.tokenSymbol || 'CRYPTO',
          tokenName: tx.tokenName,
          blockchain: tx.blockchain,
          network: tx.network || tx.blockchain,
          amount: tx.amount,
          fee: tx.fee,
          txType: tx.txType || 'incoming',
          status: tx.status,
          statusLabel: tx.statusLabel,
          formattedAmount: tx.formattedAmount,
          createdAt: tx.createdAt,
          note: tx.note,
          contractAddress: tx.contractAddress || undefined,
          confirmation: tx.confirmation,
        },
      } as any);
    },
    [router],
  );

  if (appLoading || !isAuthenticated) {
    return (
      <View
        style={{
          ...StyleSheet.absoluteFillObject,
          backgroundColor: colors.background,
          alignItems: "center",
          justifyContent: "center",
        }}
      />
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            onPress={() => handleNav("/profile")}
            style={[
              styles.avatarCircle,
              { backgroundColor: colors.surfaceLight },
            ]}
          >
            <User size={22} color={colors.textSecondary} />
          </TouchableOpacity>
          <View style={styles.headerInfo}>
            <Text style={[styles.welcomeText, { color: colors.textSecondary }]}>
              Welcome back
            </Text>
            <View style={styles.nameRow}>
              <Text
                style={[styles.userName, { color: colors.text }]}
                numberOfLines={1}
              >
                {userProfile?.username || formatUserName(userProfile) || "User"}
              </Text>
              <View
                style={[
                  styles.tagBadge,
                  { backgroundColor: colors.surfaceLight },
                ]}
              >
                <Text
                  style={[styles.tagText, { color: colors.textSecondary }]}
                  numberOfLines={1}
                >
                  @{userProfile?.username || "demouser"}
                </Text>
              </View>
            </View>
          </View>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity
            onPress={() => {
              void Haptics.selectionAsync();
              toggleTheme();
            }}
            style={[
              styles.headerIconBtn,
              {
                backgroundColor:
                  (mode === "dark" ? colors.warning : colors.info) + "20",
              },
            ]}
            testID="theme-toggle"
          >
            {mode === "dark" ? (
              <Sun size={18} color={colors.warning} />
            ) : (
              <Moon size={18} color={colors.info} />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => handleNav("/notifications")}
            style={[
              styles.headerIconBtn,
              { backgroundColor: colors.surfaceLight },
            ]}
          >
            <Bell size={18} color={colors.textSecondary} />
            {unreadCount > 0 && (
              <Animated.View
                style={[
                  styles.notifBadge,
                  {
                    backgroundColor: colors.danger,
                    transform: [{ scale: pulseAnim }],
                  },
                ]}
              >
                <Text style={styles.notifBadgeText}>
                  {unreadCount > 9 ? "9+" : unreadCount}
                </Text>
              </Animated.View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {platformStatus.maintenanceMode && (
          <View
            style={[
              styles.adminBanner,
              {
                backgroundColor: colors.warning + "15",
                borderColor: colors.warning + "30",
              },
            ]}
          >
            <Wrench size={18} color={colors.warning} />
            <View style={styles.adminBannerInfo}>
              <Text
                style={[styles.adminBannerTitle, { color: colors.warning }]}
              >
                Maintenance Mode
              </Text>
              <Text
                style={[
                  styles.adminBannerDesc,
                  { color: colors.textSecondary },
                ]}
              >
                {platformStatus.maintenanceMessage ||
                  "Platform is under maintenance. Some features may be unavailable."}
              </Text>
            </View>
          </View>
        )}

        <LinearGradient
          colors={
            mode === "dark"
              ? ["#2A1800", "#1A1000", "#0F0A00"]
              : ["#FFF8ED", "#FFF0D6", "#FFE8BF"]
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.balanceCard, { borderColor: colors.primary + "40" }]}
        >
          <View style={styles.balanceCardInnerGlow} />
          <View style={styles.balanceTop}>
            <View
              style={[
                styles.balanceAvatar,
                { backgroundColor: colors.primary },
              ]}
            >
              <Text style={styles.balanceAvatarText}>T</Text>
            </View>
            <View style={styles.balanceTitleCol}>
              <Text
                style={[
                  styles.balanceTitleText,
                  { color: mode === "dark" ? "#D4A04A" : "#8B6914" },
                ]}
              >
                Total Balance
              </Text>
              <Text
                style={[
                  styles.balanceSubText,
                  { color: mode === "dark" ? "#A07830" : "#A08040" },
                ]}
              >
                USD equivalent
              </Text>
            </View>
            <View style={styles.balanceChangeWrap}>
              <TouchableOpacity
                onPress={toggleBalanceVisible}
                style={[
                  styles.cardEyeBtn,
                  {
                    backgroundColor:
                      (mode === "dark" ? "#A07830" : "#8B6914") + "20",
                  },
                ]}
              >
                {balanceVisible ? (
                  <Eye
                    size={16}
                    color={mode === "dark" ? "#D4A04A" : "#8B6914"}
                  />
                ) : (
                  <EyeOff
                    size={16}
                    color={mode === "dark" ? "#D4A04A" : "#8B6914"}
                  />
                )}
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.totalAmountRow}>
            <Text style={[styles.totalCurrencySign, { color: colors.primary }]}>
              $
            </Text>
            <Text
              style={[
                styles.totalAmount,
                { color: mode === "dark" ? "#FFFFFF" : "#1A1200" },
              ]}
            >
              {balanceVisible
                ? totalPortfolioUsd.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })
                : "••••••••"}
            </Text>
          </View>

          <View
            style={[
              styles.balanceDivider,
              { backgroundColor: colors.primary + "25" },
            ]}
          />

          <View style={styles.balanceFooter}>
            <View style={styles.balanceStatRow}>
              <View
                style={[
                  styles.dotIndicator,
                  { backgroundColor: colors.primary },
                ]}
              />
              <Text
                style={[
                  styles.balanceStatLabel,
                  { color: mode === "dark" ? "#A07830" : "#8B6914" },
                ]}
              >
                Crypto
              </Text>
              <Text
                style={[styles.balanceStatValue, { color: colors.primary }]}
              >
                {balanceVisible
                  ? "$" + cryptoBalanceInUsd.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })
                  : "••••"}
              </Text>
            </View>
            <View
              style={[
                styles.footerDivider,
                { backgroundColor: colors.primary + "30" },
              ]}
            />
            <View style={styles.balanceStatRow}>
              <View
                style={[
                  styles.dotIndicator,
                  { backgroundColor: colors.success },
                ]}
              />
              <Text
                style={[
                  styles.balanceStatLabel,
                  { color: mode === "dark" ? "#A07830" : "#8B6914" },
                ]}
              >
                Fiat
              </Text>
              <Text
                style={[styles.balanceStatValue, { color: colors.primary }]}
              >
                {balanceVisible
                  ? "$" + fiatBalanceInUsd.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })
                  : "••••"}
              </Text>
            </View>
          </View>
        </LinearGradient>

        <View style={styles.actionsRow}>
          {actions.map((action) => (
            <TouchableOpacity
              key={action.key}
              style={styles.actionItem}
              onPress={() => handleNav(action.path)}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.actionCircle,
                  { backgroundColor: colors.primary },
                ]}
              >
                <action.icon size={22} color="#FFFFFF" />
              </View>
              <Text style={[styles.actionLabel, { color: colors.text }]}>
                {action.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View
          style={[
            styles.securityNotice,
            {
              backgroundColor: colors.surface,
              borderColor: colors.primary + "30",
            },
          ]}
        >
          <View
            style={[
              styles.securityIcon,
              { backgroundColor: colors.warning + "20" },
            ]}
          >
            <Shield size={22} color={colors.warning} />
          </View>
          <View style={styles.securityTextWrap}>
            <Text style={[styles.securityTitle, { color: colors.text }]}>
              Security Notice
            </Text>
            <Text
              style={[styles.securityDesc, { color: colors.textSecondary }]}
            >
              Never share your PIN or OTP. TenCoin will never ask for your
              password or private keys.
            </Text>
          </View>
        </View>

        {marketCoins.length > 0 && (
          <>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionLeft}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  Market
                </Text>
                <View
                  style={[styles.liveBadge, { backgroundColor: colors.success }]}
                >
                  <Text style={styles.liveBadgeText}>LIVE</Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => handleNav("/(tabs)/markets")}>
                <Text style={[styles.seeAllText, { color: colors.primary }]}>
                  See All
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.marketScroll}
            >
              {marketCoins.map((coin: any) => {
                const priceFormatted =
                  coin.price > 0
                    ? formatUsd(coin.price)
                    : coin.formattedPrice || '$0.00';
                const change24h = Number(coin.change24h ?? coin.percent_change_24h ?? 0);
                const isPositive = change24h >= 0;
                return (
                  <TouchableOpacity
                    key={coin.symbol}
                    style={[
                      styles.marketCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                    onPress={() =>
                      router.push({
                        pathname: "/crypto/coin-detail",
                        params: { symbol: coin.symbol, coinId: coin.baseCoin || coin.symbol },
                      } as any)
                    }
                    activeOpacity={0.7}
                  >
                    <View style={styles.marketCardTop}>
                      <Image
                        source={{ uri: coin.logo }}
                        style={styles.coinLogo}
                        contentFit="contain"
                      />
                      <View style={styles.marketCardInfo}>
                        <Text style={[styles.coinName, { color: colors.text }]} numberOfLines={1}>
                          {coin.name}
                        </Text>
                        <Text
                          style={[styles.coinSymbol, { color: colors.textMuted }]}
                        >
                          {coin.baseCoin || coin.symbol}
                        </Text>
                      </View>
                    </View>
                    <Text style={[styles.coinPrice, { color: colors.text }]}>
                      {priceFormatted}
                    </Text>
                    <View style={styles.marketCardBottom}>
                      <Text
                        style={[
                          styles.coinChange,
                          { color: isPositive ? colors.success : colors.danger },
                        ]}
                      >
                        {isPositive ? '+' : ''}{change24h.toFixed(2)}%
                      </Text>
                      <MiniChart
                        change24h={change24h}
                        isPositive={isPositive}
                        seed={coin.symbol}
                        width={58}
                        height={24}
                        color={isPositive ? colors.success : colors.danger}
                      />
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </>
        )}

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            My Assets
          </Text>
          <TouchableOpacity onPress={() => handleNav("/(tabs)/assets")}>
            <Text style={[styles.seeAllText, { color: colors.primary }]}>
              See All
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.walletScroll}
        >
          {walletAssets.map((asset) => (
            <TouchableOpacity
              key={asset.tokenSymbol}
              style={[
                styles.walletCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
              onPress={() =>
                router.push({
                  pathname: "/crypto/coin-detail",
                  params: { assetId: asset.tokenSymbol },
                } as any)
              }
              activeOpacity={0.7}
            >
              <View style={styles.walletCardRow}>
                <Image
                  source={{ uri: CryptoLogo(asset.tokenSymbol) }}
                  style={styles.walletCoinLogo}
                  contentFit="contain"
                />
                <View style={styles.walletCardInfo}>
                  <Text
                    style={[styles.walletCoinSymbol, { color: colors.text }]}
                  >
                    {asset.tokenSymbol}
                  </Text>
                  <Text
                    style={[
                      styles.walletCoinValue,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {balanceVisible
                      ? (Number(asset?.balanceInUsd || 0))?.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })
                      : "••••"}
                  </Text>
                </View>
                <ChevronRight size={16} color={colors.textMuted} />
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={{ height: 14 }} />

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Recent Crypto Transactions
          </Text>
          <TouchableOpacity onPress={() => router.push("/transaction/transactions" as any)}>
            <Text style={[styles.seeAll, { color: colors.primary }]}>
              See All
            </Text>
          </TouchableOpacity>
        </View>

        <CryptoTransactions
          cryptoTransLoading={cryptoTransactionLoading}
          transactions={cryptoTransactionData || []}
          handleViewReceipt={handleCryptoDetailPress}
          colors={colors}
          statusConfig={statusConfig}
          formatLocal={formatLocal}
        />

        <View style={{ height: 24 }} />
      </ScrollView>

      <Modal
        visible={showVerificationReminder}
        animationType="fade"
        transparent
      >
        <View style={styles.verifyOverlay}>
          <View
            style={[
              styles.verifyCard,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.verifyIconWrap,
                { backgroundColor: colors.primary + "15" },
              ]}
            >
              <Shield size={34} color={colors.primary} />
            </View>
            <Text style={[styles.verifyTitle, { color: colors.text }]}>
              Complete Your Identity Verification
            </Text>
            <Text style={[styles.verifyDesc, { color: colors.textSecondary }]}>
              To unlock all TENCOINX features, including deposits, withdrawals,
              trading, and referral rewards, please complete your identity
              verification.
            </Text>
            {[
              "Higher transaction limits",
              "Enhanced account security",
              "Full platform access",
            ].map((item) => (
              <View key={item} style={styles.verifyBenefitRow}>
                <CheckCircle2 size={18} color={colors.success} />
                <Text
                  style={[styles.verifyBenefitText, { color: colors.text }]}
                >
                  {item}
                </Text>
              </View>
            ))}
            <TouchableOpacity
              style={[styles.verifyNowBtn, { backgroundColor: colors.primary }]}
              onPress={() => {
                setShowVerificationReminder(false);
                handleNav("/kyc-verification/verification");
              }}
            >
              <Text style={styles.verifyNowText}>Verify Now</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.verifyLaterBtn, { borderColor: colors.border }]}
              onPress={() => setShowVerificationReminder(false)}
            >
              <Text
                style={[
                  styles.verifyLaterText,
                  { color: colors.textSecondary },
                ]}
              >
                Later
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = indexTabHomeStyles