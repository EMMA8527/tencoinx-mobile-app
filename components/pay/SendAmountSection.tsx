import React from 'react';
import { View, Text, TextInput, TouchableOpacity, Animated } from 'react-native';
import { Shield, Zap, Lock, ArrowRight, AlertTriangle } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { convertToAmount } from '@/utils/helper';
import { styles } from '@/components/pay/send-fiat.styles';

interface Props {
  currency: any;
  amount: string;
  setAmount: (val: string) => void;
  MIN_SEND: number;
  MAX_SEND: number;
  numAmount: number;
  isCrossBorder: boolean;
  pulseAnim: Animated.Value;
  isRateLocked: boolean;
  rateLockTimer: number;
  lockRate: () => void;
  senderCurrency: any;
  recipientAmount: number;
  recipientCurrency: any;
  exchangeRate: number;
  usdEquivalent: number;
  formatLocal: (val: number, cur?: any) => string;
  availableBalance: number;
}

export default function SendAmountSection({
  currency,
  amount,
  setAmount,
  MIN_SEND,
  MAX_SEND,
  numAmount,
  isCrossBorder,
  pulseAnim,
  isRateLocked,
  rateLockTimer,
  lockRate,
  senderCurrency,
  recipientAmount,
  recipientCurrency,
  exchangeRate,
  usdEquivalent,
  formatLocal,
  availableBalance,
}: Props) {
  const { colors } = useTheme();

  return (
    <>
      <View style={styles.sectionRow}>
        <View style={[styles.sectionDot, { backgroundColor: colors.primary }]} />
        <Text style={[styles.sectionLabel, { color: colors.text }]}>
          Enter Amount ({currency.code})
        </Text>
      </View>

      <View style={[styles.amountCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.amountInputRow}>
          <Text style={[styles.currencySymbol, { color: colors.primary }]}>{currency.symbol}</Text>
          <TextInput
            style={[styles.amountInput, { color: colors.text }]}
            placeholder="0.00"
            placeholderTextColor={colors.textMuted}
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={(text) => setAmount(convertToAmount(text))}
            testID="send-amount-input"
          />
          <View style={[styles.currencyTag, { backgroundColor: colors.primary + "12" }]}>
            <Text style={[styles.currencyTagText, { color: colors.primary }]}>{currency.code}</Text>
          </View>
        </View>

        <View style={[styles.limitsRow, { borderTopColor: colors.border }]}>
          <Text style={[styles.limitsText, { color: colors.textMuted }]}>Min: {formatLocal(MIN_SEND)}</Text>
          <Text style={[styles.limitsText, { color: colors.textMuted }]}>Bal: {formatLocal(availableBalance)}</Text>
          <Text style={[styles.limitsText, { color: colors.textMuted }]}>Max: {formatLocal(MAX_SEND)}</Text>
        </View>
      </View>

      {numAmount > availableBalance && (
        <Text style={[styles.limitWarning, { color: colors.danger }]}>
          Insufficient balance. Available: {formatLocal(availableBalance)}.
        </Text>
      )}

      {numAmount > 0 && numAmount < MIN_SEND && (
        <Text style={[styles.limitWarning, { color: colors.danger }]}>Minimum send amount is {formatLocal(MIN_SEND)}.</Text>
      )}
      {numAmount > MAX_SEND && (
        <Text style={[styles.limitWarning, { color: colors.danger }]}>Maximum send amount is {formatLocal(MAX_SEND)}.</Text>
      )}

      {isCrossBorder && numAmount > 0 && (
        <Animated.View
          style={[
            styles.conversionCard,
            { backgroundColor: colors.surface, borderColor: colors.border, transform: [{ scale: pulseAnim }] },
          ]}
        >
          <View style={styles.conversionHeader}>
            <View style={styles.conversionHeaderLeft}>
              <Zap size={16} color={colors.primary} />
              <Text style={[styles.conversionTitle, { color: colors.text }]}>Live Conversion</Text>
            </View>
            {isRateLocked ? (
              <View style={[styles.rateLockBadge, { backgroundColor: colors.success + "15" }]}>
                <Lock size={10} color={colors.success} />
                <Text style={[styles.rateLockText, { color: colors.success }]}>Locked {rateLockTimer}s</Text>
              </View>
            ) : (
              <TouchableOpacity style={[styles.rateLockBtn, { backgroundColor: colors.primary + "15" }]} onPress={lockRate}>
                <Lock size={10} color={colors.primary} />
                <Text style={[styles.rateLockBtnText, { color: colors.primary }]}>Lock Rate</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.conversionBody}>
            <View style={styles.conversionSide}>
              <Text style={[styles.conversionLabel, { color: colors.textSecondary }]}>You Send</Text>
              <Text style={[styles.conversionAmount, { color: colors.text }]}>{formatLocal(numAmount)}</Text>
              <Text style={[styles.conversionCurrency, { color: colors.textMuted }]}>{senderCurrency.flag} {senderCurrency.code}</Text>
            </View>

            <View style={[styles.conversionArrow, { backgroundColor: colors.primary + "15" }]}>
              <ArrowRight size={16} color={colors.primary} />
            </View>

            <View style={[styles.conversionSide, { alignItems: "flex-end" as const }]}>
              <Text style={[styles.conversionLabel, { color: colors.textSecondary }]}>They Receive</Text>
              <Text style={[styles.conversionAmount, { color: colors.success }]}>{formatLocal(recipientAmount, recipientCurrency)}</Text>
              <Text style={[styles.conversionCurrency, { color: colors.textMuted }]}>{recipientCurrency.flag} {recipientCurrency.code}</Text>
            </View>
          </View>

          <View style={[styles.conversionRateRow, { borderTopColor: colors.border }]}>
            <Text style={[styles.conversionRateLabel, { color: colors.textSecondary }]}>Exchange Rate</Text>
            <Text style={[styles.conversionRateValue, { color: colors.text }]}>
              1 {senderCurrency.code} = {exchangeRate.toFixed(4)} {recipientCurrency.code}
            </Text>
          </View>
        </Animated.View>
      )}

      {numAmount > 0 && !isCrossBorder && (
        <View style={[styles.sameSendPreview, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.sameSendRow}>
            <Text style={[styles.sameSendLabel, { color: colors.textSecondary }]}>Recipient gets</Text>
            <Text style={[styles.sameSendValue, { color: colors.success }]}>{formatLocal(numAmount, recipientCurrency)}</Text>
          </View>
          <View style={[styles.sameSendDivider, { backgroundColor: colors.border }]} />
          <View style={styles.sameSendRow}>
            <Text style={[styles.sameSendLabel, { color: colors.textSecondary }]}>Currency</Text>
            <Text style={[styles.sameSendValue, { color: colors.text }]}>{recipientCurrency.flag} {recipientCurrency.code}</Text>
          </View>
          {currency.code !== "USD" && (
            <>
              <View style={[styles.sameSendDivider, { backgroundColor: colors.border }]} />
              <View style={styles.sameSendRow}>
                <Text style={[styles.sameSendLabel, { color: colors.textSecondary }]}>USD Equivalent</Text>
                <Text style={[styles.sameSendValue, { color: colors.textSecondary }]}>
                  ${usdEquivalent.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </Text>
              </View>
            </>
          )}
        </View>
      )}

      {numAmount > 0 && (
        <>
          <View style={styles.sectionRow}>
            <View style={[styles.sectionDot, { backgroundColor: colors.primary }]} />
            <Text style={[styles.sectionLabel, { color: colors.text }]}>Fee Breakdown</Text>
          </View>

          <View style={[styles.feeCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.feeRow}>
              <Text style={[styles.feeLabel, { color: colors.textSecondary }]}>Send Amount</Text>
              <Text style={[styles.feeValue, { color: colors.text }]}>{formatLocal(numAmount)}</Text>
            </View>
            <View style={[styles.feeRow, { borderTopColor: colors.border, borderTopWidth: 0.5 }]}>
              <Text style={[styles.feeLabel, { color: colors.textSecondary }]}>Transfer Fee</Text>
              <View style={[styles.freeBadge, { backgroundColor: colors.success + "15" }]}>
                <Text style={[styles.freeBadgeText, { color: colors.success }]}>FREE</Text>
              </View>
            </View>
            <View style={[styles.feeRow, { borderTopColor: colors.border, borderTopWidth: 0.5 }]}>
              <Text style={[styles.feeLabel, { color: colors.textSecondary }]}>FX Margin</Text>
              <View style={[styles.freeBadge, { backgroundColor: colors.success + "15" }]}>
                <Text style={[styles.freeBadgeText, { color: colors.success }]}>FREE</Text>
              </View>
            </View>
            <View style={[styles.feeTotalRow, { borderTopColor: colors.border }]}>
              <Text style={[styles.feeLabelBold, { color: colors.text }]}>Total Debit</Text>
              <Text style={[styles.feeValueBold, { color: colors.text }]}>{formatLocal(numAmount)}</Text>
            </View>
            {isCrossBorder && (
              <View style={[styles.feeTotalRow, { borderTopColor: colors.border }]}>
                <Text style={[styles.feeLabelBold, { color: colors.text }]}>Recipient Gets</Text>
                <Text style={[styles.feeValueBold, { color: colors.success }]}>{formatLocal(recipientAmount, recipientCurrency)}</Text>
              </View>
            )}
            {currency.code !== "USD" && (
              <View style={[styles.feeRow, { borderTopColor: colors.border, borderTopWidth: 0.5 }]}>
                <Text style={[styles.feeLabel, { color: colors.textSecondary }]}>USD Equivalent</Text>
                <Text style={[styles.feeValue, { color: colors.textSecondary }]}>
                  ${usdEquivalent.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </Text>
              </View>
            )}
          </View>
        </>
      )}

      <View style={[styles.warningBox, { backgroundColor: colors.warning + "10", borderColor: colors.warning + "25" }]}>
        <AlertTriangle size={16} color={colors.warning} />
        <Text style={[styles.warningText, { color: colors.warning }]}>
          Verify the recipient before sending. Transfers between TENCOINX members are instant and cannot be reversed.
          {isCrossBorder ? " Cross-border amounts are auto-converted at the displayed rate." : ""}
        </Text>
      </View>
    </>
  );
}
