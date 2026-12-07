import React, { useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import {
  Building2,
  Smartphone,
  Copy,
  Wallet,
  Clock,
  CheckCircle,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import * as Clipboard from "expo-clipboard";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";
import { usePayApi } from "@/contexts/app/PayApiContext";
import FeatureRestrictionNotice from "@/components/FeatureRestrictionNotice";
import { PaymentMethods } from "@/types/pay.types";

export default function DepositFiatScreen() {
  const { colors } = useTheme();
  const { isVerified } = useAuth();
  const {
    payBalance,
    depositQuery,
  } = usePayApi();
  const [payDeposit, setPayDeposit] = useState<any>(null);
  const [payDepositLoading, setPayDepositLoading] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    setPayDepositLoading(true);
    depositQuery()
      .then((res: any) => {
        if (!active) return;
        setPayDeposit(res?.data || res || {});
      })
      .catch((err) => {
        console.error("Failed to fetch deposit info:", err);
      })
      .finally(() => {
        if (active) setPayDepositLoading(false);
      });
    return () => {
      active = false;
    };
  }, [depositQuery]);

  const router = useRouter();
  const params = useLocalSearchParams<{
    code: string;
    name: string;
    symbol: string;
    flag: string;
    rate?: number;
  } & any>();
  const currency = params;

  useEffect(() => {
    if (!isVerified) {
      Alert.alert(
        "Verification Required",
        "You must complete identity verification before making deposits.",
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

  const formatLocal = useCallback(
    (val: number): string => {
      if (currency.code === "USD") {
        return `$${val.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      }
      return `${currency.symbol}${val.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    },
    [currency],
  );

  const bankAcct = payDeposit?.BANK_TRANSFER
    ? {
      bank: payDeposit?.BANK_TRANSFER?.bankName,
      accountNumber: payDeposit?.BANK_TRANSFER?.accountNumber,
      accountName: payDeposit?.BANK_TRANSFER?.accountName,
    }
    : {
      bank: "N/A",
      accountNumber: "N/A",
      accountName: "N/A",
    };

  const mobileMoney = payDeposit?.MOBILE_MONEY
    ? {
      network: payDeposit?.MOBILE_MONEY?.network,
      phoneNumber: payDeposit?.MOBILE_MONEY?.phoneNumber,
      phonePrefix: payDeposit?.MOBILE_MONEY?.phonePrefix
    }
    : {
      network: "N/A",
      phoneNumber: "N/A",
      phonePrefix: "N/A"
    };

  const copyMobileMoneyAccount = useCallback(async () => {
    await Clipboard.setStringAsync(mobileMoney.phoneNumber);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert("Copied", "Account number copied!");
  }, [mobileMoney.phoneNumber]);

  const copyBankAccount = useCallback(async () => {
    await Clipboard.setStringAsync(bankAcct.accountNumber);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert("Copied", "Account number copied!");
  }, [bankAcct.accountNumber]);

  const methods: {
    key: PaymentMethods;
    icon: typeof Building2;
    label: string;
    color: string;
  }[] = [
      {
        key: PaymentMethods.BANK,
        icon: Building2,
        label: "Bank Transfer",
        color: colors.info,
      },
      {
        key: PaymentMethods.MOBILE_MONEY,
        icon: Smartphone,
        label: "Mobile Money",
        color: colors.warning,
      },
    ];

  const estimatedTime = method === PaymentMethods.BANK ? "1–5 minutes" : "Instant";

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          headerStyle: { backgroundColor: colors.headerBg },
          headerTintColor: colors.text,
          title: "Deposit",
        }}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        <FeatureRestrictionNotice feature="fiatDepositsEnabled" />
        <View
          style={[
            styles.balancePreview,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.balancePreviewLeft}>
            <Wallet size={16} color={colors.primary} />
            <Text
              style={[
                styles.balancePreviewLabel,
                { color: colors.textSecondary },
              ]}
            >
              Current Balance
            </Text>
          </View>
          <Text style={[styles.balancePreviewValue, { color: colors.text }]}>
            {formatLocal(payBalance)}
          </Text>
        </View>

        <Text style={[styles.label, { color: colors.textSecondary }]}>
          Select Deposit Method
        </Text>
        <View style={styles.methodRow}>
          {methods.map((m) => (
            <TouchableOpacity
              key={m.key}
              style={[
                styles.methodCard,
                {
                  backgroundColor:
                    method === m.key ? m.color + "20" : colors.surface,
                  borderColor: method === m.key ? m.color : colors.border,
                },
              ]}
              onPress={() => setMethod(m.key)}
            >
              <m.icon
                size={24}
                color={method === m.key ? m.color : colors.textMuted}
              />
              <Text
                style={[
                  styles.methodLabel,
                  { color: method === m.key ? m.color : colors.textSecondary },
                ]}
              >
                {m.label}
              </Text>
            </TouchableOpacity>
          ))}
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
            <CheckCircle size={14} color={colors.success} />
            <Text
              style={[styles.estimateLabel, { color: colors.textSecondary }]}
            >
              Deposit Fee
            </Text>
            <Text style={[styles.estimateValue, { color: colors.success }]}>
              FREE
            </Text>
          </View>
        </View>

        {method === PaymentMethods.BANK && (
          <View
            style={[
              styles.accountCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.accountTitle, { color: colors.text }]}>
              Your Bank Account
            </Text>
            <View
              style={[styles.accountRow, { borderBottomColor: colors.border }]}
            >
              <Text
                style={[styles.accountLabel, { color: colors.textSecondary }]}
              >
                Bank
              </Text>
              <Text style={[styles.accountValue, { color: colors.text }]}>
                {bankAcct.bank}
              </Text>
            </View>
            <View
              style={[styles.accountRow, { borderBottomColor: colors.border }]}
            >
              <Text
                style={[styles.accountLabel, { color: colors.textSecondary }]}
              >
                Account No.
              </Text>
              <View style={styles.copyRow}>
                <Text style={[styles.accountValue, { color: colors.text }]}>
                  {bankAcct.accountNumber}
                </Text>
                <TouchableOpacity onPress={copyBankAccount}>
                  <Copy size={16} color={colors.primary} />
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.accountRow}>
              <Text
                style={[styles.accountLabel, { color: colors.textSecondary }]}
              >
                Name
              </Text>
              <Text style={[styles.accountValue, { color: colors.text }]}>
                {bankAcct.accountName}
              </Text>
            </View>
          </View>
        )}

        {method === PaymentMethods.MOBILE_MONEY && (
          <View
            style={[
              styles.accountCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.accountTitle, { color: colors.text }]}>
              Your Mobile Money Account
            </Text>
            <View
              style={[styles.accountRow, { borderBottomColor: colors.border }]}
            >
              <Text
                style={[styles.accountLabel, { color: colors.textSecondary }]}
              >
                Network
              </Text>
              <Text style={[styles.accountValue, { color: colors.text }]}>
                {mobileMoney.network}
              </Text>
            </View>
            <View
              style={[styles.accountRow, { borderBottomColor: colors.border }]}
            >
              <Text
                style={[styles.accountLabel, { color: colors.textSecondary }]}
              >
                Phone Number
              </Text>
              <View style={styles.copyRow}>
                <Text style={[styles.accountValue, { color: colors.text }]}>
                  {mobileMoney?.phoneNumber}
                </Text>
                <TouchableOpacity onPress={copyMobileMoneyAccount}>
                  <Copy size={16} color={colors.primary} />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        <Text style={[styles.footerNote, { color: colors.textMuted }]}>
          All transactions are monitored for security.
        </Text>
      </ScrollView>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 20, paddingBottom: 40 },
  balancePreview: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  balancePreviewLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  balancePreviewLabel: { fontSize: 13 },
  balancePreviewValue: { fontSize: 16, fontWeight: "700" as const },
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
    gap: 8,
  },
  methodLabel: {
    fontSize: 11,
    fontWeight: "600" as const,
    textAlign: "center" as const,
  },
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
  accountCard: { borderRadius: 14, borderWidth: 1, padding: 16, marginTop: 16 },
  accountTitle: { fontSize: 16, fontWeight: "700" as const, marginBottom: 12 },
  accountRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
  },
  accountLabel: { fontSize: 13 },
  accountValue: { fontSize: 14, fontWeight: "600" as const },
  copyRow: { flexDirection: "row", alignItems: "center", gap: 8 },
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
  termsToggle: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 16,
  },
  termsToggleLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  termsToggleTitle: { fontSize: 14, fontWeight: "600" as const },
  termsExpandedCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    marginTop: 8,
  },
  termSection: { paddingVertical: 4 },
  termSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  termSectionTitle: { fontSize: 13, fontWeight: "600" as const },
  termBullet: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingVertical: 3,
    gap: 8,
  },
  termDot: { width: 5, height: 5, borderRadius: 2.5, marginTop: 6 },
  termBulletText: { flex: 1, fontSize: 12, lineHeight: 17 },
  termDivider: { height: 1, marginVertical: 10 },
  agreementSection: { marginTop: 12 },
  termsRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginBottom: 8,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 1,
  },
  termsText: { flex: 1, fontSize: 12, lineHeight: 17 },
  warningBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginTop: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  warningText: { flex: 1, fontSize: 13, lineHeight: 18 },
  depositBtn: {
    height: 56,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 20,
  },
  depositBtnText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "700" as const,
  },
  footerNote: { fontSize: 11, textAlign: "center" as const, marginTop: 12 },
});
