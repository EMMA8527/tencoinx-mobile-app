import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';

export interface TradeSummaryRow {
  label: string;
  value: string;
  highlight?: boolean;
}

interface TradeSummaryCardProps {
  rows: TradeSummaryRow[];
  title?: string;
}

export default React.memo(function TradeSummaryCard({
  rows,
  title = 'Order Summary',
}: TradeSummaryCardProps) {
  const { colors } = useTheme();

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text style={[styles.title, { color: colors.textSecondary }]}>{title}</Text>
      {rows.map((row, index) => (
        <View
          key={row.label}
          style={[
            styles.row,
            index > 0 && {
              borderTopWidth: 0.5,
              borderTopColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.label, { color: colors.textSecondary }]}>{row.label}</Text>
          <Text
            style={[
              styles.value,
              { color: row.highlight ? colors.primary : colors.text },
              row.highlight && styles.valueHighlight,
            ]}
          >
            {row.value}
          </Text>
        </View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 24,
  },
  title: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  label: {
    fontSize: 13,
  },
  value: {
    fontSize: 13,
    fontWeight: '600',
  },
  valueHighlight: {
    fontSize: 15,
    fontWeight: '700',
  },
});
