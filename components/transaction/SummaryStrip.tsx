import React from 'react';
import { StyleSheet, View } from 'react-native';
import { StatStrip, type StatCell } from '@/components/ui/StatStrip';
import { Text } from '@/components/ui/Text';
import { spacing } from '@/constants/layout';
import { formatDecimal, formatSummedFiat } from './format';
import { periodLabel, type Period } from './filters';
import type { Summary } from './queries';

/** Whole amounts read better without ".00" in a narrow cell; any real cents stay. */
const trimCents = (text: string): string => text.replace(/\.00$/, '');

export interface SummaryStripProps {
  summary: Summary;
  period: Period;
}

function cellsFor(summary: Summary): { cells: StatCell[]; note: string } {
  if (summary.kind === 'money') {
    const { value } = summary;
    return {
      cells: [
        { label: 'Money in', value: trimCents(formatSummedFiat(value.totalReceived, value.symbol)) },
        { label: 'Money out', value: trimCents(formatSummedFiat(value.totalSent, value.symbol)) },
        { label: 'Transactions', value: String(value.txCount) },
      ],
      note: 'Totals count pending, not failed or cancelled. The count includes every status.',
    };
  }
  const { value } = summary;
  // The currency goes in the label: a code in front of the figure would not fit three cells across
  const fiat = (amount: string): string => trimCents(formatDecimal(amount, 2));
  return {
    cells: [
      { label: `Spent on buys (${value.currency})`, value: fiat(value.spent) },
      { label: `From sales (${value.currency})`, value: fiat(value.received) },
      { label: 'Trades', value: String(value.count) },
    ],
    note: 'Failed and cancelled trades are left out.',
  };
}

/**
 * The server's totals for the whole period. They ignore the type, status and search filters on purpose, so the strip
 * says so: figures that changed with a half-loaded list would be wrong.
 */
export function SummaryStrip({ summary, period }: SummaryStripProps) {
  const { cells, note } = cellsFor(summary);
  const heading = period === 'all' ? 'All time' : periodLabel(period);
  return (
    <View style={styles.wrap}>
      <StatStrip cells={cells} accessibilityLabel={`${heading} summary`} testID="summary-strip" />
      <Text variant="caption" color="textSecondary" style={styles.note}>
        {`${heading}, whatever the filters. ${note}`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm, paddingBottom: spacing.sm },
  note: { paddingHorizontal: spacing.xs },
});
