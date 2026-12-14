import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii, spacing } from '@/constants/layout';
import { Skeleton } from './Skeleton';
import { Text } from './Text';

export interface StatCell {
  /** What the figure is: "Friends invited". Up to two lines. */
  label: string;
  /** The figure, already formatted ("12", "₦56,400"). Zero is a real value. `null` means unknown: an en dash, never 0. */
  value: string | null;
  /** A 16 pt neutral icon above the figure. Optional. */
  icon?: LucideIcon;
}

export interface StatStripProps {
  /** Two to four cells, front of the funnel first. Extra cells are ignored. */
  cells: readonly StatCell[];
  /** Spoken name of the group: "Your referrals". */
  accessibilityLabel: string;
  /** A skeleton block per figure; labels stay. */
  loading?: boolean;
  /** `card`: its own card. `inline`: no card, a top hairline only, to sit at the bottom of another card (the card balance). */
  variant?: 'card' | 'inline';
  testID?: string;
}

const MAX_CELLS = 4;
const UNKNOWN = '–';

/** Short figures in one row. Not tappable: if the numbers need drilling into, add a "View" link below the strip. */
export function StatStrip({ cells, accessibilityLabel, loading = false, variant = 'card', testID }: StatStripProps) {
  const { colors } = useTheme();
  const shown = cells.slice(0, MAX_CELLS);

  return (
    <View
      testID={testID}
      accessibilityRole="summary"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ busy: loading }}
      style={[
        styles.strip,
        variant === 'card'
          ? { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: layout.hairline, borderRadius: radii.card }
          : { borderTopColor: colors.border, borderTopWidth: layout.hairline },
      ]}
    >
      {shown.map((cell, index) => {
        const Icon = cell.icon;
        const spoken = loading ? `${cell.label}, loading` : `${cell.label}, ${cell.value ?? 'not available'}`;
        return (
          <View
            key={cell.label}
            accessible
            accessibilityLabel={spoken}
            style={[styles.cell, index > 0 ? { borderLeftColor: colors.border, borderLeftWidth: layout.hairline } : null]}
          >
            {Icon ? <Icon size={16} color={colors.textSecondary} strokeWidth={1.75} /> : null}
            {loading ? (
              <Skeleton width={56} height={15} radius={4} style={styles.skeleton} />
            ) : (
              // Values never wrap: the type steps down first (a long naira figure in a quarter of the row)
              <Text variant="figure" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} importantForAccessibility="no">
                {cell.value ?? UNKNOWN}
              </Text>
            )}
            <Text variant="caption" color="textSecondary" numberOfLines={2} importantForAccessibility="no">
              {cell.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { flexDirection: 'row', paddingVertical: layout.cardPadding },
  cell: { flex: 1, minWidth: 0, gap: 2, paddingLeft: layout.cardPadding, paddingRight: spacing.sm },
  skeleton: { marginVertical: 2 },
});
