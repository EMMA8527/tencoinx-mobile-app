import React from 'react';
import { View, Text } from 'react-native';
import { Info } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { styles } from '@/components/pay/send-fiat.styles';

export default function TransferTips() {
  const { colors } = useTheme();

  return (
    <View style={[styles.tipsCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.tipsHeader}>
        <Info size={16} color={colors.primary} />
        <Text style={[styles.tipsTitle, { color: colors.text }]}>Transfer Tips</Text>
      </View>
      <View style={styles.tipItem}>
        <View style={[styles.tipDot, { backgroundColor: colors.success }]} />
        <Text style={[styles.tipText, { color: colors.textSecondary }]}>
          Zero fees on all member-to-member transfers
        </Text>
      </View>
      <View style={styles.tipItem}>
        <View style={[styles.tipDot, { backgroundColor: colors.info }]} />
        <Text style={[styles.tipText, { color: colors.textSecondary }]}>
          Cross-border amounts auto-convert at live rates
        </Text>
      </View>
      <View style={styles.tipItem}>
        <View style={[styles.tipDot, { backgroundColor: colors.warning }]} />
        <Text style={[styles.tipText, { color: colors.textSecondary }]}>
          Lock the exchange rate for 30 seconds before sending
        </Text>
      </View>
      <View style={styles.tipItem}>
        <View style={[styles.tipDot, { backgroundColor: colors.primary }]} />
        <Text style={[styles.tipText, { color: colors.textSecondary }]}>
          Star recipients to add them to your favourites
        </Text>
      </View>
    </View>
  );
}
