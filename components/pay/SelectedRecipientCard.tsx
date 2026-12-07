import React from 'react';
import { View, Text, TouchableOpacity, Animated, StyleSheet } from 'react-native';
import { CheckCircle, X, Globe, TrendingUp, User, Hash, ArrowLeftRight, ArrowRight, AlertTriangle } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { PayoutRecipientInfo } from '@/types/pay.types';
import { formatUserName } from '@/utils';

interface Props {
  recipient: PayoutRecipientInfo;
  recipientAnim: Animated.Value;
  onClear: () => void;
  isCrossBorder: boolean;
  senderCurrency: any;
  recipientCurrency: any;
  exchangeRate: number;
}

export default function SelectedRecipientCard({
  recipient,
  recipientAnim,
  onClear,
  isCrossBorder,
  senderCurrency,
  recipientCurrency,
  exchangeRate,
}: Props) {
  const { colors } = useTheme();

  return (
    <Animated.View
      style={[
        styles.recipientCard,
        {
          backgroundColor: colors.surface,
          borderColor: colors.primary + "40",
          opacity: recipientAnim,
          transform: [
            {
              scale: recipientAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [0.95, 1],
              }),
            },
          ],
        },
      ]}
    >
      <View style={styles.recipientCardHeader}>
        <View style={[styles.recipientBadge, { backgroundColor: colors.success + "15" }]}>
          <CheckCircle size={10} color={colors.success} />
          <Text style={[styles.recipientBadgeText, { color: colors.success }]}>
            Recipient Found
          </Text>
        </View>
        <View style={styles.recipientHeaderActions}>
          <TouchableOpacity onPress={onClear} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <X size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.recipientTop}>
        <View style={[styles.recipientAvatar, { backgroundColor: colors.primary + "20" }]}>
          <Text style={[styles.recipientInitial, { color: colors.primary }]}>
            {recipient.profileInitial}
          </Text>
        </View>
        <View style={styles.recipientInfo}>
          <View style={styles.recipientNameRow}>
            <Text style={[styles.recipientName, { color: colors.text }]}>
              {formatUserName(recipient)}
            </Text>
            {recipient.verified && (
              <View style={[styles.verifiedBadge, { backgroundColor: "#0ECB81" + "20" }]}>
                <CheckCircle size={10} color="#0ECB81" />
                <Text style={styles.verifiedText}>Verified</Text>
              </View>
            )}
          </View>
          <Text style={[styles.recipientUsername, { color: colors.textSecondary }]}>
            @{recipient.username}
          </Text>
        </View>
      </View>

      <View style={[styles.recipientDetailsGrid, { borderTopColor: colors.border }]}>
        <View style={[styles.recipientDetailBox, { backgroundColor: colors.background }]}>
          <Globe size={13} color={colors.info} />
          <Text style={[styles.recipientDetailLabel, { color: colors.textMuted }]}>Country</Text>
          <Text style={[styles.recipientDetailValue, { color: colors.text }]}>
            {recipient.flag} {recipient.country}
          </Text>
        </View>
        <View style={[styles.recipientDetailBox, { backgroundColor: colors.background }]}>
          <TrendingUp size={13} color={colors.primary} />
          <Text style={[styles.recipientDetailLabel, { color: colors.textMuted }]}>Currency</Text>
          <Text style={[styles.recipientDetailValue, { color: colors.text }]}>
            {recipient.currency.symbol} {recipient?.currency.code}
          </Text>
        </View>
        {recipient.accountType && (
          <View style={[styles.recipientDetailBox, { backgroundColor: colors.background }]}>
            <User size={13} color={colors.textSecondary} />
            <Text style={[styles.recipientDetailLabel, { color: colors.textMuted }]}>Account</Text>
            <Text style={[styles.recipientDetailValue, { color: colors.text }]}>{recipient.accountType}</Text>
          </View>
        )}
        <View style={[styles.recipientDetailBox, { backgroundColor: colors.background }]}>
          <Hash size={13} color={colors.textSecondary} />
          <Text style={[styles.recipientDetailLabel, { color: colors.textMuted }]}>UID</Text>
          <Text style={[styles.recipientDetailValue, { color: colors.text }]}>{recipient.uid}</Text>
        </View>
      </View>

      {isCrossBorder && (
        <View style={[styles.fxRateCard, { backgroundColor: colors.info + "08", borderColor: colors.info + "25" }]}>
          <View style={styles.fxRateHeader}>
            <ArrowLeftRight size={14} color={colors.info} />
            <Text style={[styles.fxRateTitle, { color: colors.info }]}>Cross-Border FX Rate</Text>
          </View>
          <View style={styles.fxRateBody}>
            <View style={styles.fxRateSide}>
              <Text style={[styles.fxRateFlag]}>{senderCurrency.flag}</Text>
              <Text style={[styles.fxRateCode, { color: colors.text }]}>1 {senderCurrency.code}</Text>
            </View>
            <View style={[styles.fxRateArrow, { backgroundColor: colors.info + "20" }]}>
              <ArrowRight size={12} color={colors.info} />
            </View>
            <View style={[styles.fxRateSide, { alignItems: "flex-end" as const }]}>
              <Text style={[styles.fxRateFlag]}>{recipientCurrency.flag}</Text>
              <Text style={[styles.fxRateCode, { color: colors.text }]}>{exchangeRate.toFixed(4)} {recipientCurrency.code}</Text>
            </View>
          </View>
          <Text style={[styles.fxRateNote, { color: colors.info }]}>Auto-converted to {recipientCurrency.code} on transfer</Text>
        </View>
      )}

      {!isCrossBorder && (
        <View style={[styles.sameCurrencyBadge, { backgroundColor: colors.success + "10", borderColor: colors.success + "25" }]}>
          <CheckCircle size={13} color={colors.success} />
          <Text style={[styles.sameCurrencyText, { color: colors.success }]}>
            Same currency ({recipientCurrency.code}) - No conversion needed
          </Text>
        </View>
      )}

      {!recipient.verified && (
        <View style={[styles.unverifiedWarning, { backgroundColor: colors.warning + "12" }]}>
          <AlertTriangle size={12} color={colors.warning} />
          <Text style={[styles.unverifiedText, { color: colors.warning }]}>
            This user is not yet verified. Proceed with caution.
          </Text>
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  recipientCard: { marginTop: 10, borderRadius: 20, borderWidth: 1, padding: 16, marginBottom: 24 },
  recipientCardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  recipientBadge: { flexDirection: "row", alignItems: "center", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, gap: 4 },
  recipientBadgeText: { fontSize: 11, fontWeight: "700" as const, textTransform: "uppercase" as const, letterSpacing: 0.5 },
  recipientHeaderActions: { flexDirection: "row", gap: 12 },
  recipientTop: { flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 20 },
  recipientAvatar: { width: 56, height: 56, borderRadius: 28, justifyContent: "center", alignItems: "center" },
  recipientInitial: { fontSize: 24, fontWeight: "700" as const },
  recipientInfo: { flex: 1 },
  recipientNameRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 },
  recipientName: { fontSize: 18, fontWeight: "700" as const },
  verifiedBadge: { flexDirection: "row", alignItems: "center", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8, gap: 3 },
  verifiedText: { color: "#0ECB81", fontSize: 10, fontWeight: "700" as const },
  recipientUsername: { fontSize: 14 },
  recipientDetailsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingTop: 16, borderTopWidth: 1, marginBottom: 16 },
  recipientDetailBox: { flex: 1, minWidth: "45%", padding: 12, borderRadius: 12 },
  recipientDetailLabel: { fontSize: 12, marginBottom: 4 },
  recipientDetailValue: { fontSize: 14, fontWeight: "600" as const },
  fxRateCard: { borderRadius: 16, borderWidth: 1, padding: 16, marginBottom: 16 },
  fxRateHeader: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 12 },
  fxRateTitle: { fontSize: 13, fontWeight: "600" as const },
  fxRateBody: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  fxRateSide: { flex: 1 },
  fxRateFlag: { fontSize: 24, marginBottom: 4 },
  fxRateCode: { fontSize: 15, fontWeight: "700" as const },
  fxRateArrow: { width: 32, height: 32, borderRadius: 16, justifyContent: "center", alignItems: "center" },
  fxRateNote: { fontSize: 12, textAlign: "center" as const },
  sameCurrencyBadge: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 12, borderWidth: 1, marginBottom: 16 },
  sameCurrencyText: { fontSize: 13, fontWeight: "500" as const },
  unverifiedWarning: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 12 },
  unverifiedText: { fontSize: 13, fontWeight: "500" as const },
});
