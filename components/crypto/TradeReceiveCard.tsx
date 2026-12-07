import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';

interface TradeReceiveCardProps {
  label: string;
  receiveAmountText: string;
  subText?: string;
}

export default React.memo(function TradeReceiveCard({
  label,
  receiveAmountText,
  subText,
}: TradeReceiveCardProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>{label}</Text>
      <View style={[styles.receiveCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.receiveAmount, { color: colors.text }]}>{receiveAmountText}</Text>
        {Boolean(subText) && (
          <Text style={[styles.receiveSub, { color: colors.textSecondary }]}>{subText}</Text>
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  receiveCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  receiveAmount: {
    fontSize: 22,
    fontWeight: '800',
  },
  receiveSub: {
    fontSize: 13,
    marginTop: 4,
  },
});
