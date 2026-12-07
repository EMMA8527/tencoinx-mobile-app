import React, {
  useCallback,
  useMemo,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Animated,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import {
  Eye,
  EyeOff,
  Bell,
  Download,
  Upload,
  Send,
  ChevronRight,
  Lock,
  Wallet,
  Info,
  Shield,
  FileText,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Users,
  Sun,
  Moon,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";
import { useFeatureAccess } from "@/hooks/useFeatureAccess";
import { useRemoteConfig } from "@/contexts/RemoteConfigContext";
import { payTabHomeStyles } from "@/styles/pay/pay-tab.styles";
import { usePayApi } from "@/contexts/app/PayApiContext";
import PayTransactions from "@/components/pay/pay-transactions";
import { PayTransactionResponseItem, PayTransactionsPayload } from "@/types/pay.types";
import { statusConfig } from "@/types/general";

export default function PayScreen() {
  const {
    colors,
    mode,
    balanceVisible,
    toggleBalanceVisible,
    currency,
    lockedFunds,
    toggleTheme,
    formatFiatAmount,
  } = useTheme();
  const { isVerified } = useAuth();
  const {
    payBalance,
    payData,
    payTransactions,
    payTransLoading,
    payTransRefetch,
    payBalanceRefetch,
  } = usePayApi();

  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await Promise.allSettled([
        payBalanceRefetch?.(),
        payTransRefetch?.(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [payBalanceRefetch, payTransRefetch]);

  const { ensureAccess } = useFeatureAccess();
  const { platformStatus } = useRemoteConfig();

  const insets = useSafeAreaInsets();
  const router = useRouter();

  const glowAnim = useRef(new Animated.Value(0)).current;
  const txLoadingAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 3000,
          useNativeDriver: false,
        }),
        Animated.timing(glowAnim, {
          toValue: 0,
          duration: 3000,
          useNativeDriver: false,
        }),
      ]),
    );

    animation.start();
    return () => animation.stop();
  }, [glowAnim]);

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(txLoadingAnim, {
          toValue: 1,
          duration: 850,
          useNativeDriver: true,
        }),
        Animated.timing(txLoadingAnim, {
          toValue: 0,
          duration: 850,
          useNativeDriver: true,
        }),
      ]),
    );

    animation.start();
    return () => animation.stop();
  }, [txLoadingAnim]);

  const glowOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.2, 0.5],
  });

  const txLoadingOpacity = txLoadingAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.45, 1],
  });

  const formatLocal = useCallback(
    (amount: number): string => {
      return `${currency.symbol}${Math.abs(amount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    },
    [currency],
  );

  const payTransactionItems = useMemo<PayTransactionResponseItem[]>(() => {
    const payload = payTransactions as PayTransactionsPayload | undefined;

    if (Array.isArray(payload)) return payload;
    if (!payload || typeof payload !== "object") return [];

    return (payload.items || []
    );
  }, [payTransactions]);

  const handleDeposit = useCallback(() => {
    if (!isVerified) {
      Alert.alert(
        "Verification Required",
        "Complete verification to access deposits.",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Verify Now",
            onPress: () => router.push("/kyc-verification/verification" as any),
          },
        ],
      );
      return;
    }
    if (!ensureAccess("fiatDepositsEnabled")) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push({
      pathname: "/pay/deposit-fiat",
      params: { ...currency },
    } as any);
  }, [router, currency, isVerified, ensureAccess]);

  const handleWithdraw = useCallback(() => {
    if (!isVerified) {
      Alert.alert(
        "Verification Required",
        "Complete verification to access withdrawals.",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Verify Now",
            onPress: () => router.push("/kyc-verification/verification" as any),
          },
        ],
      );
      return;
    }
    if (!ensureAccess("fiatWithdrawalsEnabled")) return;
    if (lockedFunds) {
      Alert.alert(
        "Funds Locked",
        "Your funds are currently locked. Please unlock in Settings to withdraw.",
      );
      return;
    }
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push({
      pathname: "/pay/withdraw-fiat",
      params: { ...currency },
    } as any);
  }, [
    router,
    lockedFunds,
    currency,
    isVerified,
    ensureAccess,
  ]);

  const handleViewReceipt = useCallback(
    (tx: PayTransactionResponseItem) => {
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
          direction: tx.direction || tx.type,
          currencyCode: tx.currency || currency.code,
          currencySymbol: tx.symbol || currency.symbol,
          formattedAmount: tx.formattedAmount,
          statusLabel: tx.statusLabel,
          relativeTime: tx.time,
          hasReceipt:
            typeof tx.hasReceipt === "boolean"
              ? String(tx.hasReceipt)
              : undefined,
        },
      });
    },
    [currency.code, currency.symbol, router],
  );

  const handleSend = useCallback(
    (sendTo?: string) => {
      if (!isVerified) {
        Alert.alert(
          "Verification Required",
          "Complete verification to send money.",
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Verify Now",
              onPress: () => router.push("/kyc-verification/verification" as any),
            },
          ],
        );
        return;
      }
      if (!ensureAccess("fiatSendEnabled")) return;
      void Haptics.impactAsync(
        sendTo ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium,
      );
      router.push({
        pathname: "/pay/send-fiat",
        params: sendTo ? { ...currency, sendTo } : { ...currency },
      } as any);
    },
    [router, isVerified, currency, ensureAccess],
  );

  const todaySpent = useMemo(() => {
    return payTransactionItems
      .filter(
        (t) =>
          t.type !== "deposit" &&
          t.type !== "credit" &&
          t.type !== "request" &&
          t.type !== "receive" &&
          t.status !== "failed",
      )
      .reduce((sum, t) => sum + Math.abs(t.amountLocal), 0);
  }, [payTransactionItems]);

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.background, paddingTop: insets.top },
      ]}
    >
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Pay</Text>
        <View style={styles.headerRight}>
          <TouchableOpacity
            onPress={toggleBalanceVisible}
            style={[styles.iconBtn, { backgroundColor: colors.surfaceLight }]}
          >
            {balanceVisible ? (
              <Eye size={18} color={colors.textSecondary} />
            ) : (
              <EyeOff size={18} color={colors.textSecondary} />
            )}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={toggleTheme}
            style={[
              styles.iconBtn,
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
            onPress={() => router.push("/notifications" as any)}
            style={[styles.iconBtn, { backgroundColor: colors.surfaceLight }]}
          >
            <Bell size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <View
          style={[
            styles.balanceHero,
            {
              backgroundColor: mode === "dark" ? "#0F1318" : colors.surface,
              borderColor: colors.primary + "30",
            },
          ]}
        >
          <Animated.View
            style={[
              styles.glowOrb,
              { backgroundColor: colors.primary, opacity: glowOpacity },
            ]}
          />
          <Animated.View
            style={[
              styles.glowOrbRight,
              { backgroundColor: colors.success, opacity: glowOpacity },
            ]}
          />

          <View style={styles.heroTop}>
            <View
              style={[
                styles.walletBadge,
                { backgroundColor: colors.primary + "20" },
              ]}
            >
              <Wallet size={16} color={colors.primary} />
              <Text style={[styles.walletBadgeText, { color: colors.primary }]}>
                {payData?.wallet?.label}
              </Text>
            </View>
            <View style={styles.heroTopRight}>
              {isVerified && (
                <View
                  style={[
                    styles.kycBadge,
                    { backgroundColor: colors.success + "18" },
                  ]}
                >
                  <Shield size={11} color={colors.success} />
                  <Text style={[styles.kycText, { color: colors.success }]}>
                    KYC
                  </Text>
                </View>
              )}
              <TouchableOpacity
                onPress={toggleBalanceVisible}
                style={[
                  styles.eyeBtn,
                  { backgroundColor: colors.surfaceLight },
                ]}
              >
                {balanceVisible ? (
                  <Eye size={16} color={colors.textSecondary} />
                ) : (
                  <EyeOff size={16} color={colors.textSecondary} />
                )}
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.currencyRow}>
            <Text style={styles.currencyFlag}>{currency.flag}</Text>
            <Text
              style={[styles.currencyName, { color: colors.textSecondary }]}
            >
              {currency.name}
            </Text>
            <Text
              style={[styles.currencyCodeText, { color: colors.textMuted }]}
            >
              ({currency.code})
            </Text>
          </View>

          <Text style={[styles.balanceLabel, { color: colors.textSecondary }]}>
            Available Balance
          </Text>
          <Text style={[styles.balanceAmount, { color: colors.text }]}>
            {balanceVisible
              ? payBalance
                ? formatLocal(payBalance)
                : "0.00"
              : "••••••••"}
          </Text>

          {lockedFunds && (
            <View
              style={[
                styles.lockedBanner,
                { backgroundColor: colors.danger + "15" },
              ]}
            >
              <Lock size={14} color={colors.danger} />
              <Text style={[styles.lockedBannerText, { color: colors.danger }]}>
                Funds are currently locked
              </Text>
            </View>
          )}

          <View
            style={[
              styles.heroDivider,
              { backgroundColor: colors.primary + "15" },
            ]}
          />

          <View style={styles.heroFooter}>
            <View style={styles.heroFooterItem}>
              <Text
                style={[styles.heroFooterLabel, { color: colors.textMuted }]}
              >
                VIP Tier
              </Text>
              <Text style={[styles.heroFooterValue, { color: colors.primary }]}>
                {payData?.vipTier}
              </Text>
            </View>
            <View
              style={[
                styles.heroFooterDivider,
                { backgroundColor: colors.border },
              ]}
            />
            <View style={styles.heroFooterItem}>
              <Text
                style={[styles.heroFooterLabel, { color: colors.textMuted }]}
              >
                Rate
              </Text>
              <Text style={[styles.heroFooterValue, { color: colors.text }]}>
                {payData?.exchangeRate?.formatted ?? "--"}
              </Text>
            </View>
            <View
              style={[
                styles.heroFooterDivider,
                { backgroundColor: colors.border },
              ]}
            />
            <View style={styles.heroFooterItem}>
              <Text
                style={[styles.heroFooterLabel, { color: colors.textMuted }]}
              >
                Status
              </Text>
              <View style={styles.statusRow}>
                <View
                  style={[
                    styles.statusDot,
                    { backgroundColor: colors.success },
                  ]}
                />
                <Text
                  style={[
                    styles.heroFooterValue,
                    { color: colors.success, textTransform: "capitalize" },
                  ]}
                >
                  {payData?.accountStatus}
                </Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.actionRow}>
          {[
            {
              key: "deposit",
              icon: Download,
              label: "Deposit",
              color: colors.success,
              onPress: handleDeposit,
            },
            {
              key: "withdraw",
              icon: Upload,
              label: "Withdraw",
              color: colors.danger,
              onPress: handleWithdraw,
            },
            {
              key: "send",
              icon: Send,
              label: "Send",
              color: colors.info,
              onPress: () => handleSend(),
            },
          ]
            .filter((action) => payData?.actions?.includes(action.key))
            .map((action) => (
              <TouchableOpacity
                key={action.key}
                style={[
                  styles.actionBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
                onPress={action.onPress}
                activeOpacity={0.7}
              >
                <View
                  style={[
                    styles.actionIcon,
                    { backgroundColor: action.color + "15" },
                  ]}
                >
                  <action.icon size={20} color={action.color} />
                </View>
                <Text style={[styles.actionLabel, { color: colors.text }]}>
                  {action.label}
                </Text>
              </TouchableOpacity>
            ))}
        </View>

        <View style={styles.quickSendSection}>
          <View style={styles.quickSendHeader}>
            <View style={styles.quickSendLeft}>
              <Users size={16} color={colors.primary} />
              <Text style={[styles.quickSendTitle, { color: colors.text }]}>
                Quick Send
              </Text>
            </View>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickSendList}
          >
            {payData?.quickSend?.map((contact) => (
              <TouchableOpacity
                key={contact?.id}
                style={[
                  styles.quickSendItem,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
                onPress={() => handleSend(contact?.username ?? undefined)}
                activeOpacity={0.7}
              >
                <View
                  style={[
                    styles.quickSendAvatar,
                    { backgroundColor: colors.primary + "15" },
                  ]}
                >
                  <Text style={styles.quickSendEmoji}>
                    {contact?.avatar ?? "👤"}
                  </Text>
                </View>
                <Text
                  style={[styles.quickSendName, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {contact?.name}
                </Text>
                <Text
                  style={[
                    styles.quickSendUsername,
                    { color: colors.textMuted },
                  ]}
                  numberOfLines={1}
                >
                  {contact?.username}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={styles.quickLinksRow}>
          <TouchableOpacity
            style={[
              styles.quickLink,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            onPress={() => router.push("/pay/payment-methods" as any)}
          >
            <View
              style={[
                styles.quickLinkIcon,
                { backgroundColor: colors.primary + "15" },
              ]}
            >
              <Wallet size={18} color={colors.primary} />
            </View>
            <Text style={[styles.quickLinkText, { color: colors.text }]}>
              Payment Methods
            </Text>
            <ChevronRight size={14} color={colors.textMuted} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.quickLink,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            onPress={() => router.push("/transaction/transactions" as any)}
          >
            <View
              style={[
                styles.quickLinkIcon,
                { backgroundColor: colors.info + "15" },
              ]}
            >
              <FileText size={18} color={colors.info} />
            </View>
            <Text style={[styles.quickLinkText, { color: colors.text }]}>
              Full History
            </Text>
            <ChevronRight size={14} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        <View
          style={[
            styles.feeInfoCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.feeInfoHeader}>
            <Info size={16} color={colors.primary} />
            <Text style={[styles.feeInfoTitle, { color: colors.text }]}>
              Fee Schedule ({currency.code})
            </Text>
          </View>
          <View
            style={[styles.feeInfoRow, { borderBottomColor: colors.border }]}
          >
            <Text
              style={[styles.feeInfoLabel, { color: colors.textSecondary }]}
            >
              Deposit
            </Text>
            <Text style={[styles.feeInfoValue, { color: colors.success }]}>
              FREE
            </Text>
          </View>
          <View
            style={[styles.feeInfoRow, { borderBottomColor: colors.border }]}
          >
            <Text
              style={[styles.feeInfoLabel, { color: colors.textSecondary }]}
            >
              Withdrawal (Bank/MoMo)
            </Text>
            <Text style={[styles.feeInfoValue, { color: colors.warning }]}>
              {platformStatus.fiatWithdrawFeePercent > 0
                ? `${platformStatus.fiatWithdrawFeePercent}%`
                : "FREE"}
            </Text>
          </View>
          <View
            style={[styles.feeInfoRow, { borderBottomWidth: 0 }]}
          >
            <Text
              style={[styles.feeInfoLabel, { color: colors.textSecondary }]}
            >
              Send to TCX User
            </Text>
            <Text style={[styles.feeInfoValue, { color: colors.success }]}>
              FREE
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.complianceNote,
            {
              backgroundColor: colors.primary + "08",
              borderColor: colors.primary + "20",
            },
          ]}
        >
          <Shield size={14} color={colors.primary} />
          <Text
            style={[styles.complianceText, { color: colors.textSecondary }]}
          >
            KYC Protected Transactions · TCX complies with financial regulations
            and anti-fraud policies.
          </Text>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Recent Transactions
          </Text>
          <TouchableOpacity onPress={() => router.push("/transaction/transactions" as any)}>
            <Text style={[styles.seeAll, { color: colors.primary }]}>
              See All
            </Text>
          </TouchableOpacity>
        </View>

        <PayTransactions
          payTransLoading={payTransLoading}
          recentTransactions={payTransactionItems}
          handleViewReceipt={handleViewReceipt}
          txLoadingOpacity={txLoadingOpacity}
          colors={colors}
          statusConfig={statusConfig}
          formatLocal={formatLocal}
        />

        {!isVerified && (
          <TouchableOpacity
            style={[
              styles.verifyBanner,
              {
                backgroundColor: colors.warning + "10",
                borderColor: colors.warning + "30",
              },
            ]}
            onPress={() => router.push("/kyc-verification/verification" as any)}
            activeOpacity={0.8}
          >
            <View
              style={[
                styles.verifyBannerIcon,
                { backgroundColor: colors.warning + "20" },
              ]}
            >
              <AlertTriangle size={18} color={colors.warning} />
            </View>
            <View style={styles.verifyBannerText}>
              <Text style={[styles.verifyTitle, { color: colors.text }]}>
                Complete Verification
              </Text>
              <Text style={[styles.verifySub, { color: colors.textSecondary }]}>
                Verify your identity to unlock full features and higher limits
              </Text>
            </View>
            <ChevronRight size={16} color={colors.warning} />
          </TouchableOpacity>
        )}

        <View style={{ height: 20 }} />
      </ScrollView>
    </View>
  );
}

const styles = payTabHomeStyles;
