import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, spacing } from '@/constants/layout';
import { Card } from './Card';
import { CopyButton } from './CopyField';
import { Text } from './Text';

export interface DetailItem {
  label: string;
  /** Already formatted. `null` means unknown: an en dash, never a made-up value. */
  value: string | null;
  /** Adds a 44 pt copy button; the label says what it copies ("Copy transaction ID"). */
  copyLabel?: string;
  /** What screen readers hear after the copy. Defaults to "Copied". */
  copiedMessage?: string;
  /** `wrap` (default): a long value breaks over lines. `middle`: one line cut in the middle, for IDs, hashes and addresses. */
  overflow?: 'wrap' | 'middle';
  /** The total row: strong label, gold figure, a hairline above it. One per list, last. */
  emphasis?: boolean;
}

export interface DetailRowsProps {
  rows: readonly DetailItem[];
  /** Draw the surrounding card. Turn off to sit inside another card. Default on. */
  card?: boolean;
  testID?: string;
}

const UNKNOWN = '–';

/** Label and value pairs for receipts and reviews: dividers between rows, copy where it helps, an emphasised total. */
export function DetailRows({ rows, card = true, testID }: DetailRowsProps) {
  const { colors } = useTheme();

  const list = (
    <View testID={card ? undefined : testID}>
      {rows.map((row, index) => (
        // A receipt's rows are a fixed, ordered list: label is unique within it
        <View key={`${index}-${row.label}`}>
          {index > 0 ? <View style={[styles.rule, { backgroundColor: colors.border }]} /> : null}
          <DetailRow row={row} />
        </View>
      ))}
    </View>
  );

  return card ? (
    <Card testID={testID} style={styles.card}>
      {list}
    </Card>
  ) : (
    list
  );
}

function DetailRow({ row }: { row: DetailItem }) {
  const { label, value, copyLabel, copiedMessage, overflow = 'wrap', emphasis = false } = row;
  const shown = value ?? UNKNOWN;
  const middle = overflow === 'middle';

  return (
    <View style={[styles.row, emphasis ? styles.emphasisRow : null]}>
      <View
        accessible
        accessibilityLabel={`${label}, ${value ?? 'not available'}`}
        style={styles.pair}
      >
        <Text variant={emphasis ? 'bodyStrong' : 'body'} color={emphasis ? 'text' : 'textSecondary'} style={styles.label} importantForAccessibility="no">
          {label}
        </Text>
        <Text
          variant={emphasis ? 'figure' : 'bodyStrong'}
          color={emphasis ? 'primaryLight' : 'text'}
          tabular
          align="right"
          numberOfLines={middle ? 1 : undefined}
          ellipsizeMode={middle ? 'middle' : undefined}
          style={styles.value}
          importantForAccessibility="no"
        >
          {shown}
        </Text>
      </View>
      {copyLabel && value ? <CopyButton value={value} label={copyLabel} copiedMessage={copiedMessage} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { paddingHorizontal: layout.cardPadding },
  rule: { height: layout.hairline },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: layout.touchTarget },
  emphasisRow: { paddingVertical: spacing.xs },
  pair: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: spacing.lg, paddingVertical: spacing.md },
  label: { flexShrink: 0, maxWidth: '42%' },
  value: { flex: 1, minWidth: 0 },
});
