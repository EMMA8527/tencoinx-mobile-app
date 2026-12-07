import React from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';

interface TradeAmountCardProps {
  label: string;
  amount: string;
  onChangeAmount: (val: string) => void;
  currencyCode: string;
  currencyFlag?: string;
  minAmount: number;
  maxAmount: number;
  formatLimit: (amount: number) => string;
  balanceText?: string;
  onMaxPress?: () => void;
  placeholder?: string;
  equivalentText?: string;
  /** Validation message shown under the limits, e.g. insufficient balance. */
  errorText?: string;
}

export default React.memo(function TradeAmountCard({
  label,
  amount,
  onChangeAmount,
  currencyCode,
  currencyFlag,
  minAmount,
  maxAmount,
  formatLimit,
  balanceText,
  onMaxPress,
  placeholder = '0.00',
  equivalentText,
  errorText,
}: TradeAmountCardProps) {
  const { colors } = useTheme();
  const numAmount = parseFloat(amount) || 0;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>{label}</Text>
        {Boolean(balanceText) && (
          <View style={styles.balanceRow}>
            <Text style={[styles.balanceText, { color: colors.textSecondary }]}>
              {balanceText}
            </Text>
            {Boolean(onMaxPress) && (
              <TouchableOpacity
                onPress={onMaxPress}
                style={[styles.maxBtn, { backgroundColor: colors.primary + '18' }]}
                activeOpacity={0.7}
              >
                <Text style={[styles.maxBtnText, { color: colors.primary }]}>MAX</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      <View style={[styles.amountCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.amountRow}>
          <TextInput
            style={[styles.amountInput, { color: colors.text }]}
            value={amount}
            onChangeText={onChangeAmount}
            placeholder={placeholder}
            placeholderTextColor={colors.textSecondary}
            keyboardType="decimal-pad"
          />
          <View style={[styles.currencyBadge, { backgroundColor: colors.primary + '15' }]}>
            {Boolean(currencyFlag) && <Text style={styles.currencyFlag}>{currencyFlag}</Text>}
            <Text style={[styles.currencyCode, { color: colors.primary }]}>{currencyCode}</Text>
          </View>
        </View>

        {Boolean(equivalentText) && (
          <Text style={{ fontSize: 13, color: colors.primary, marginTop: 4, fontWeight: '600' }}>
            {equivalentText}
          </Text>
        )}

        <View style={styles.limitsRow}>
          <Text style={[styles.limitsText, { color: colors.textSecondary }]}>
            Min: {formatLimit(minAmount)}
          </Text>
          <Text style={[styles.limitsText, { color: colors.textSecondary }]}>
            Max: {formatLimit(maxAmount)}
          </Text>
        </View>

        {numAmount > 0 && numAmount < minAmount && (
          <Text style={[styles.limitWarning, { color: colors.danger }]}>
            Minimum amount is {formatLimit(minAmount)}.
          </Text>
        )}
        {numAmount > maxAmount && (
          <Text style={[styles.limitWarning, { color: colors.danger }]}>
            Maximum amount is {formatLimit(maxAmount)}.
          </Text>
        )}
        {Boolean(errorText) && (
          <Text style={[styles.limitWarning, { color: colors.danger }]}>{errorText}</Text>
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  balanceText: {
    fontSize: 12,
    fontWeight: '500',
  },
  maxBtn: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  maxBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  amountCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  amountInput: {
    flex: 1,
    fontSize: 28,
    fontWeight: '700',
    paddingVertical: 4,
  },
  currencyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 6,
  },
  currencyFlag: {
    fontSize: 16,
  },
  currencyCode: {
    fontSize: 14,
    fontWeight: '700',
  },
  limitsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 0.5,
    borderTopColor: 'rgba(150, 150, 150, 0.2)',
  },
  limitsText: {
    fontSize: 12,
  },
  limitWarning: {
    fontSize: 12,
    marginTop: 6,
    fontWeight: '500',
  },
});
