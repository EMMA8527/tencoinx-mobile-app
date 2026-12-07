import React, { useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import {
  Building2,
  Smartphone,
  AlertTriangle,
  CheckCircle,
  User,
  Info,
  TrendingUp,
  Wallet,
  Shield,
  Clock,
} from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";
import ReviewModal from "@/components/ReviewModal";
import PinConfirmModal from "@/components/PinConfirmModal";
import { useRemoteConfig } from "@/contexts/RemoteConfigContext";
import { useFeatureAccess } from "@/hooks/useFeatureAccess";
import FeatureRestrictionNotice from "@/components/FeatureRestrictionNotice";
import { convertToAmount, maskNumber } from "@/utils/helper";
import { PaymentMethod } from "@/types/general";
import { showMessage } from "react-native-flash-message";
import { usePayApi } from "@/contexts/app/PayApiContext";
import { PaymentMethods } from "@/types/pay.types";
import AccountSelectionDropdown from "@/components/pay/AccountSelectionDropdown";

export default function WithdrawFiatScreen() {
  const { colors, lockedFunds } = useTheme();
  const { isVerified } = useAuth();
  const {
    payWithdraw,
    payWithdrawing,
    userPayoutAccountsQuery,
    payBalance,
  } = usePayApi();
  const [userPayoutAccounts, setUserPayoutAccounts] = useState<any[]>([]);
  const [userPayoutAccountsLoading, setUserPayoutAccountsLoading] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    setUserPayoutAccountsLoading(true);
    userPayoutAccountsQuery()
      .then((res: any) => {
        if (!active) return;
        const accounts = res?.data ?? res ?? [];
        if (Array.isArray(accounts)) {
          setUserPayoutAccounts(accounts);
        }
      })
      .catch((err) => {
        console.error("Failed to fetch payout accounts:", err);
      })
      .finally(() => {
        if (active) setUserPayoutAccountsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userPayoutAccountsQuery]);
  const { platformStatus } = useRemoteConfig();
  const { ensureAccess } = useFeatureAccess();
  const router = useRouter();
  const params = useLocalSearchParams<{
    code: string;
    name: string;
    symbol: string;
    flag: string;
    // rate?: number;
  }>();
  const currency = params;

  const MIN_WITHDRAWAL = platformStatus.fiatWithdrawMin;
  const MAX_WITHDRAWAL = platformStatus.fiatWithdrawMax;

  // Charged on top of the amount; the recipient gets the full amount entered
  const WITHDRAWAL_FEE_PERCENT = platformStatus.fiatWithdrawFeePercent;

  useEffect(() => {
    if (!isVerified) {
      Alert.alert(
        "Verification Required",
        "You must complete identity verification before making withdrawals.",
        [
          { text: "Cancel", style: "cancel", onPress: () => router.back() },
          {
            text: "Verify Now",
            onPress: () => router.replace("/kyc-verification/verification" as any),
          },
        ],
      );
    }
  }, [isVerified, router]);
  const [method, setMethod] = useState<PaymentMethods>(PaymentMethods.BANK);
  const [amount, setAmount] = useState("");
  const [accountDetails, setAccountDetails] = useState("");
  const [selectedAccount, setSelectedAccount] = useState<PaymentMethod | null>(
    null,
  );
  const [showReview, setShowReview] = useState<boolean>(false);
  const [showPinConfirm, setShowPinConfirm] = useState<boolean>(false);

  const numAmount = parseFloat(amount) || 0;
  const withdrawalFee = Math.round(numAmount * WITHDRAWAL_FEE_PERCENT) / 100;
  const totalDebit = numAmount + withdrawalFee;
  const insufficientBalance = numAmount > 0 && totalDebit > payBalance;

  const filteredAccounts = userPayoutAccounts?.filter(
    (a: any) => a.paymentMethod == PaymentMethods.BANK,
  ) || [];

  const filteredMobileMoney = userPayoutAccounts?.filter(
    (a: any) => a.paymentMethod == PaymentMethods.MOBILE_MONEY,
  ) || [];

  const formatLocal = useCallback(
    (val: number): string => {
      if (currency.code === "USD") {
        return `$${val.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      }
      return `${currency.symbol}${val.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    },
    [currency],
  );

  const handleSendMax = useCallback(() => {
    const maxBeforeFee = payBalance / (1 + WITHDRAWAL_FEE_PERCENT / 100);
    setAmount(Math.floor(Math.min(maxBeforeFee, MAX_WITHDRAWAL)).toString());
  }, [payBalance, WITHDRAWAL_FEE_PERCENT, MAX_WITHDRAWAL]);

  const handleWithdraw = useCallback(() => {
    if (!ensureAccess("fiatWithdrawalsEnabled")) return;
    if (lockedFunds) {
      Alert.alert(
        "Funds Locked",
        "Your funds are currently locked. Please unlock in Settings to withdraw.",
      );
      return;
    }
    if (method !== PaymentMethods.USER && numAmount < MIN_WITHDRAWAL) {
      Alert.alert(
        "Below Minimum",
        `Minimum withdrawal is ${formatLocal(MIN_WITHDRAWAL)}.`,
      );
      return;
    }
    if (method !== PaymentMethods.USER && numAmount > MAX_WITHDRAWAL) {
      Alert.alert(
        "Exceeds Limit",
        `Maximum withdrawal per transaction is ${formatLocal(MAX_WITHDRAWAL)}.`,
      );
      return;
    }
    if (numAmount < 1) {
      Alert.alert("Invalid Amount", "Please enter a valid amount.");
      return;
    }
    if (totalDebit > payBalance) {
      Alert.alert(
        "Insufficient Balance",
        `This withdrawal needs ${formatLocal(totalDebit)} including the ${WITHDRAWAL_FEE_PERCENT}% fee, but your balance is ${formatLocal(payBalance)}.`,
      );
      return;
    }
    if (method !== PaymentMethods.USER && !selectedAccount && !accountDetails.trim()) {
      Alert.alert(
        "Missing Details",
        "Please select a saved bank account or saved mobile money account",
      );
      return;
    }
    setShowReview(true);
  }, [
    numAmount,
    totalDebit,
    WITHDRAWAL_FEE_PERCENT,
    accountDetails,
    lockedFunds,
    method,
    selectedAccount,
    payBalance,
    formatLocal,
    MIN_WITHDRAWAL,
    MAX_WITHDRAWAL,
    ensureAccess,
  ]);

  const getRecipientDisplay = useCallback(() => {
    if (selectedAccount)
      return `${selectedAccount.bankName} (${selectedAccount.accountNumber})`;
    return accountDetails;
  }, [method, selectedAccount, accountDetails]);

  const handleReviewConfirm = useCallback(() => {
    setShowReview(false);
    setShowPinConfirm(true);
  }, []);

  const handleConfirm = useCallback(async (pin: string) => {
    setShowPinConfirm(false);

    try {
      await payWithdraw({
        amount: String(numAmount),
        payoutAccountId: selectedAccount?.id!,
        pin: pin,
      });

      showMessage({
        message: "Withdrawal Successful",
        type: "success",
      });

      setAmount("");
      setAccountDetails("");
      setSelectedAccount(null);
    } catch (err: any) {
      setAmount("");
      setAccountDetails("");
      setSelectedAccount(null);
      showMessage({
        message: err?.message || err?.Message,
        // description: "This is our second message",
        type: "danger",
      });
    }
  }, [
    numAmount,
    method,
    formatLocal,
    withdrawalFee,
    currency,
    router,
    payWithdraw,
    selectedAccount,
    getRecipientDisplay,
  ]);

  const estimatedTime = method === PaymentMethods.USER ? "Instant" : "1–15 minutes";

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          headerStyle: { backgroundColor: colors.headerBg },
          headerTintColor: colors.text,
          title: "Withdraw",
        }}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        <FeatureRestrictionNotice feature="fiatWithdrawalsEnabled" />
        <View
          style={[
            styles.balanceCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.balanceCardTop}>
            <View style={styles.balanceCardLeft}>
              <Wallet size={16} color={colors.primary} />
              <Text
                style={[
                  styles.balanceCardLabel,
                  { color: colors.textSecondary },
                ]}
              >
                Available Balance
              </Text>
            </View>
            {lockedFunds && (
              <View
                style={[
                  styles.lockedPill,
                  { backgroundColor: colors.danger + "18" },
                ]}
              >
                <Shield size={10} color={colors.danger} />
                <Text style={[styles.lockedPillText, { color: colors.danger }]}>
                  Locked
                </Text>
              </View>
            )}
          </View>
          <Text style={[styles.balanceCardAmount, { color: colors.text }]}>
            {formatLocal(payBalance)}
          </Text>
          {numAmount > 0 && (
            <Text
              style={[styles.balanceAfter, { color: colors.textSecondary }]}
            >
              After withdrawal:{" "}
              {formatLocal(Math.max(0, payBalance - totalDebit))}
            </Text>
          )}
        </View>

        <View
          style={[
            styles.kycNotice,
            {
              backgroundColor: colors.primary + "08",
              borderColor: colors.primary + "20",
            },
          ]}
        >
          <Shield size={14} color={colors.primary} />
          <Text style={[styles.kycNoticeText, { color: colors.textSecondary }]}>
            You can only withdraw to a bank account in your verified name.
            Third-party withdrawals are not supported.
          </Text>
        </View>

        <Text style={[styles.label, { color: colors.textSecondary }]}>
          Withdrawal Method
        </Text>
        <View style={styles.methodRow}>
          <TouchableOpacity
            style={[
              styles.methodCard,
              {
                backgroundColor:
                  method == PaymentMethods.BANK
                    ? colors.info + "20"
                    : colors.surface,
                borderColor:
                  method == PaymentMethods.BANK ? colors.info : colors.border,
              },
            ]}
            onPress={() => {
              setMethod(PaymentMethods.BANK);
              setSelectedAccount(null);
            }}
          >
            <Building2
              size={22}
              color={method == PaymentMethods.BANK ? colors.info : colors.textMuted}
            />
            <Text
              style={[
                styles.methodLabel,
                {
                  color:
                    method == PaymentMethods.BANK
                      ? colors.info
                      : colors.textSecondary,
                },
              ]}
            >
              Bank
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.methodCard,
              {
                backgroundColor:
                  method === PaymentMethods.MOBILE_MONEY ? colors.warning + "20" : colors.surface,
                borderColor: method === PaymentMethods.MOBILE_MONEY ? colors.warning : colors.border,
              },
            ]}
            onPress={() => {
              setMethod(PaymentMethods.MOBILE_MONEY);
              setSelectedAccount(null);
            }}
          >
            <Smartphone
              size={22}
              color={method === PaymentMethods.MOBILE_MONEY ? colors.warning : colors.textMuted}
            />
            <Text
              style={[
                styles.methodLabel,
                {
                  color:
                    method === PaymentMethods.MOBILE_MONEY ? colors.warning : colors.textSecondary,
                },
              ]}
            >
              Mobile Money
            </Text>
          </TouchableOpacity>
        </View>

        <View
          style={[
            styles.estimateRow,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.estimateItem}>
            <Clock size={14} color={colors.info} />
            <Text
              style={[styles.estimateLabel, { color: colors.textSecondary }]}
            >
              Est. Arrival
            </Text>
            <Text style={[styles.estimateValue, { color: colors.text }]}>
              {estimatedTime}
            </Text>
          </View>
          <View
            style={[styles.estimateDivider, { backgroundColor: colors.border }]}
          />
          <View style={styles.estimateItem}>
            <Info size={14} color={colors.warning} />
            <Text
              style={[styles.estimateLabel, { color: colors.textSecondary }]}
            >
              Fee
            </Text>
            <Text
              style={[
                styles.estimateValue,
                { color: method === PaymentMethods.USER ? colors.success : colors.warning },
              ]}
            >
              {method === PaymentMethods.USER ? "FREE" : `${WITHDRAWAL_FEE_PERCENT}%`}
            </Text>
          </View>
        </View>

        {method === PaymentMethods.BANK && (
          <View style={{ marginBottom: 20 }}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Select Bank Account
            </Text>
            <AccountSelectionDropdown
              accounts={filteredAccounts || []}
              selectedAccount={selectedAccount}
              onSelect={setSelectedAccount}
              onAddMethod={() => router.push("/pay/payment-methods" as any)}
              type={PaymentMethods.BANK}
            />
          </View>
        )}

        {method === PaymentMethods.MOBILE_MONEY && (
          <View style={{ marginBottom: 20 }}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Select Mobile Money Account
            </Text>
            <AccountSelectionDropdown
              accounts={filteredMobileMoney || []}
              selectedAccount={selectedAccount}
              onSelect={setSelectedAccount}
              onAddMethod={() => router.push("/pay/payment-methods" as any)}
              type={PaymentMethods.MOBILE_MONEY}
            />
          </View>
        )}

        <View style={styles.amountHeader}>
          <Text
            style={[
              styles.label,
              { color: colors.textSecondary, marginTop: 0 },
            ]}
          >
            Amount ({currency.code})
          </Text>
          <TouchableOpacity onPress={handleSendMax}>
            <Text style={[styles.sendMaxText, { color: colors.primary }]}>
              Send Max
            </Text>
          </TouchableOpacity>
        </View>
        <View
          style={[
            styles.inputBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.currencySymbol, { color: colors.primary }]}>
            {currency.symbol}
          </Text>
          <TextInput
            style={[styles.input, { color: colors.text }]}
            placeholder="0.00"
            placeholderTextColor={colors.textMuted}
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={(text) => {
              setAmount(convertToAmount(text));
            }}
          />
        </View>

        {insufficientBalance && (
          <Text style={[styles.errorText, { color: colors.danger }]}>
            Insufficient balance. You need {formatLocal(totalDebit)} including the fee.
          </Text>
        )}

        {numAmount > 0 && (
          <View
            style={[
              styles.feeCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.feeRow}>
              <Text style={[styles.feeLabel, { color: colors.textSecondary }]}>
                Amount
              </Text>
              <Text style={[styles.feeValue, { color: colors.text }]}>
                {formatLocal(numAmount)}
              </Text>
            </View>
            <View
              style={[
                styles.feeRow,
                styles.feeBorder,
                { borderTopColor: colors.border },
              ]}
            >
              <View style={styles.feeLabelRow}>
                <Text
                  style={[styles.feeLabel, { color: colors.textSecondary }]}
                >
                  Withdrawal Fee ({WITHDRAWAL_FEE_PERCENT}%)
                </Text>
              </View>
              <Text
                style={[
                  styles.feeValue,
                  {
                    color: colors.warning,
                  },
                ]}
              >
                {formatLocal(withdrawalFee)}
              </Text>
            </View>
            <View
              style={[
                styles.feeRow,
                styles.feeBorder,
                { borderTopColor: colors.border },
              ]}
            >
              <Text style={[styles.feeLabel, { color: colors.textSecondary }]}>
                Total Debit
              </Text>
              <Text
                style={[
                  styles.feeValue,
                  { color: colors.danger },
                ]}
              >
                {formatLocal(totalDebit)}
              </Text>
            </View>
            <View
              style={[
                styles.feeRow,
                styles.feeBorder,
                { borderTopColor: colors.border },
              ]}
            >
              <Text style={[styles.feeLabelBold, { color: colors.text }]}>
                You Receive
              </Text>
              <Text style={[styles.feeValueBold, { color: colors.success }]}>
                {formatLocal(numAmount)}
              </Text>
            </View>
          </View>
        )}

        {lockedFunds && (
          <View
            style={[
              styles.warningBox,
              {
                backgroundColor: colors.danger + "12",
                borderColor: colors.danger + "30",
              },
            ]}
          >
            <AlertTriangle size={18} color={colors.danger} />
            <Text style={[styles.warningText, { color: colors.danger }]}>
              Your funds are currently locked. Go to Settings → Lock Funds to
              unlock before withdrawing.
            </Text>
          </View>
        )}

        <View
          style={[
            styles.warningBox,
            {
              backgroundColor: colors.warning + "12",
              borderColor: colors.warning + "30",
            },
          ]}
        >
          <AlertTriangle size={18} color={colors.warning} />
          <Text style={[styles.warningText, { color: colors.warning }]}>
            {`Withdrawals are processed within ${estimatedTime}. A ${WITHDRAWAL_FEE_PERCENT}% withdrawal fee is added to the amount. Ensure your account details are correct.`}
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.withdrawBtn,
            {
              backgroundColor: colors.danger,
              opacity: numAmount > 0 && !lockedFunds && !insufficientBalance ? 1 : 0.5,
            },
          ]}
          onPress={handleWithdraw}
          disabled={
            numAmount <= 0 ||
            lockedFunds ||
            insufficientBalance ||
            (method === PaymentMethods.BANK && filteredAccounts?.length === 0) ||
            (method === PaymentMethods.MOBILE_MONEY && filteredMobileMoney?.length === 0)
          }
        >
          {payWithdrawing ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <Text style={styles.withdrawBtnText}>
              {method === PaymentMethods.BANK
                ? `Send ${formatLocal(numAmount)}`
                : `Withdraw ${formatLocal(numAmount)}`}
            </Text>)}
        </TouchableOpacity>

        <Text style={[styles.footerNote, { color: colors.textMuted }]}>
          All transactions are monitored for security.
        </Text>
      </ScrollView>

      <ReviewModal
        visible={showReview}
        isLoading={payWithdrawing}
        onClose={() => setShowReview(false)}
        onConfirm={handleReviewConfirm}
        title={"Confirm Withdrawal"}
        items={[
          {
            label: "Method",
            value:
              method === PaymentMethods.BANK
                ? "Bank Transfer"
                : "Mobile Money"
          },
          {
            label: "Account",
            value: getRecipientDisplay(),
          },
          { label: "Amount", value: formatLocal(numAmount) },
          {
            label: `Withdrawal Fee (${WITHDRAWAL_FEE_PERCENT}%)`,
            value: formatLocal(withdrawalFee),
          },
          {
            label: "Total Debit",
            value: formatLocal(totalDebit),
          },
          {
            label: "You Receive",
            value: formatLocal(numAmount),
            highlight: true,
          },
          { label: "Currency", value: `${currency.flag} ${currency.code}` },
          { label: "Est. Arrival", value: estimatedTime },
        ]}
        warning={`Withdrawal is irreversible. A ${WITHDRAWAL_FEE_PERCENT}% withdrawal fee will be deducted from your balance on top of the amount. Please verify your account details.`}
        confirmText={"Confirm Withdrawal"}
      />
      <PinConfirmModal
        visible={showPinConfirm}
        onClose={() => setShowPinConfirm(false)}
        onConfirm={handleConfirm}
        title="Confirm Transaction PIN"
        subtitle="Enter your 4-digit PIN to authorize this withdrawal"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 20, paddingBottom: 40 },
  balanceCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
    marginBottom: 10,
  },
  balanceCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  balanceCardLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  balanceCardLabel: { fontSize: 13 },
  balanceCardAmount: { fontSize: 28, fontWeight: "800" as const },
  balanceAfter: { fontSize: 12, marginTop: 4 },
  lockedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  lockedPillText: { fontSize: 10, fontWeight: "700" as const },
  rateCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  rateLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  rateLabel: { fontSize: 13 },
  rateValue: { fontSize: 14, fontWeight: "700" as const },
  kycNotice: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
  },
  kycNoticeText: { flex: 1, fontSize: 12, lineHeight: 17 },
  label: {
    fontSize: 14,
    fontWeight: "600" as const,
    marginBottom: 8,
    marginTop: 16,
  },
  methodRow: { flexDirection: "row", gap: 10 },
  methodCard: {
    flex: 1,
    alignItems: "center",
    padding: 16,
    borderRadius: 14,
    borderWidth: 1.5,
    gap: 6,
  },
  methodLabel: { fontSize: 12, fontWeight: "600" as const },
  estimateRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 12,
  },
  estimateItem: { flex: 1, alignItems: "center", gap: 4 },
  estimateLabel: { fontSize: 11 },
  estimateValue: { fontSize: 13, fontWeight: "700" as const },
  estimateDivider: { width: 1, height: 36 },
  savedAccount: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
  },
  savedIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  savedInfo: { flex: 1 },
  savedName: { fontSize: 15, fontWeight: "600" as const },
  savedDetails: { fontSize: 13, marginTop: 2 },
  addMethodBtn: {
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: "dashed",
    alignItems: "center",
    marginTop: 4,
  },
  addMethodText: { fontSize: 14, fontWeight: "600" as const },
  textInput: {
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontSize: 16,
  },
  usernameInput: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  textInputInner: { flex: 1, fontSize: 16 },
  amountHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 16,
    marginBottom: 8,
  },
  sendMaxText: { fontSize: 13, fontWeight: "700" as const },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
  },
  currencySymbol: { fontSize: 24, fontWeight: "700" as const, marginRight: 8 },
  input: { flex: 1, fontSize: 24, fontWeight: "700" as const },
  limitsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 6,
    paddingHorizontal: 4,
  },
  limitsText: { fontSize: 11 },
  usdEquivText: { fontSize: 13, marginTop: 6, marginLeft: 4 },
  errorText: { fontSize: 12, fontWeight: "500" as const, marginTop: 6, paddingHorizontal: 4 },
  feeCard: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
    marginTop: 16,
  },
  feeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  feeBorder: { borderTopWidth: 0.5 },
  feeLabelRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  feeLabel: { fontSize: 13 },
  feeValue: { fontSize: 13, fontWeight: "600" as const },
  feeLabelBold: { fontSize: 14, fontWeight: "700" as const },
  feeValueBold: { fontSize: 14, fontWeight: "700" as const },
  warningBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginTop: 16,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  warningText: { flex: 1, fontSize: 13, lineHeight: 18 },
  withdrawBtn: {
    height: 56,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 20,
  },
  withdrawBtnText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "700" as const,
  },
  footerNote: { fontSize: 11, textAlign: "center" as const, marginTop: 12 },
});
