import React from 'react';
import { StyleSheet, View, type DimensionValue } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii, spacing } from '@/constants/layout';
import { Card } from './Card';
import { Skeleton } from './Skeleton';

export interface ListSkeletonProps {
  /** `transaction`: icon well, two lines, an amount and a status chip (TransactionRow). `list`: icon well and two lines (ListRow). */
  variant?: 'transaction' | 'list';
  /** How many rows. Default 5. */
  rows?: number;
  /** Inside a `surface` card with inset hairlines, as a ListGroup. Turn off to sit inside your own card. Default on. */
  grouped?: boolean;
  testID?: string;
}

const DEFAULT_ROWS = 5;
const ICON_INSET = layout.cardPadding + 32 + spacing.md;

// Varied line widths read as text, not as a table of identical bars
const TITLE_WIDTHS: readonly DimensionValue[] = ['58%', '46%', '64%', '52%', '40%'];
const SUBTITLE_WIDTHS: readonly DimensionValue[] = ['34%', '42%', '28%', '38%', '30%'];

/** Rows in the exact layout of ListRow and TransactionRow, so nothing jumps when the data arrives. */
export function ListSkeleton({ variant = 'transaction', rows = DEFAULT_ROWS, grouped = true, testID }: ListSkeletonProps) {
  const { colors } = useTheme();
  const count = Math.max(0, Math.floor(rows));

  const items = Array.from({ length: count }, (_, index) => (
    <View key={index}>
      {index > 0 ? <View style={[styles.rule, { backgroundColor: colors.border, marginLeft: grouped ? ICON_INSET : 0 }]} /> : null}
      <View style={styles.row}>
        <Skeleton width={32} height={32} radius={radii.full} />
        <View style={styles.main}>
          <Skeleton width={TITLE_WIDTHS[index % TITLE_WIDTHS.length]} height={13} radius={4} />
          <Skeleton width={SUBTITLE_WIDTHS[index % SUBTITLE_WIDTHS.length]} height={11} radius={4} />
        </View>
        {variant === 'transaction' ? (
          <View style={styles.end}>
            <Skeleton width={72} height={15} radius={4} />
            <Skeleton width={52} height={18} radius={radii.full} />
          </View>
        ) : null}
      </View>
    </View>
  ));

  return (
    <View testID={testID} accessible accessibilityLabel="Loading" accessibilityState={{ busy: true }}>
      {grouped ? <Card>{items}</Card> : items}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: layout.listRowHeight,
    paddingVertical: spacing.sm,
    paddingHorizontal: layout.cardPadding,
  },
  main: { flex: 1, gap: 6 },
  end: { alignItems: 'flex-end', gap: 4 },
  rule: { height: layout.hairline },
});
