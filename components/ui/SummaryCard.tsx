import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, spacing } from '@/constants/layout';
import { HeroCard } from './HeroCard';
import { Skeleton } from './Skeleton';
import { Text } from './Text';

export interface SummaryLine {
  /** "Card creation", "Network fee". */
  label: string;
  /** Already formatted. `null` means unknown: an en dash. */
  value: string | null;
}

export interface SummaryCardProps {
  /** The lines that add up to the total, as the server sent them. */
  lines: readonly SummaryLine[];
  /** "You pay", "You receive". */
  totalLabel: string;
  /** The server's total, already formatted. `null` means unknown: an en dash, never a guess. */
  total: string | null;
  /** A short line under the total ("Arrives in about 5 minutes."). */
  note?: string;
  /** While a quote is on its way: skeleton blocks for the figures. Labels stay. */
  loading?: boolean;
  testID?: string;
}

const UNKNOWN = '–';

/**
 * The gold-edged total: lines above, a hairline, then the figure the screen is about in `display`. It is the screen's
 * hero, so it takes the one gold border: do not put a second gold-bordered card on the same screen.
 * The total is a live region, so a screen reader hears it change as the quote does. Never add or compute amounts here.
 */
export function SummaryCard({ lines, totalLabel, total, note, loading = false, testID }: SummaryCardProps) {
  const { colors } = useTheme();

  return (
    <HeroCard testID={testID} accessibilityLabel={totalLabel} style={styles.card}>
      {lines.map((line, index) => (
        <View
          key={`${index}-${line.label}`}
          accessible
          accessibilityLabel={`${line.label}, ${loading ? 'loading' : (line.value ?? 'not available')}`}
          style={styles.line}
        >
          <Text variant="body" color="textSecondary" style={styles.lineLabel} importantForAccessibility="no">
            {line.label}
          </Text>
          {loading ? (
            <Skeleton width={64} height={13} radius={4} />
          ) : (
            <Text variant="body" tabular align="right" style={styles.lineValue} importantForAccessibility="no">
              {line.value ?? UNKNOWN}
            </Text>
          )}
        </View>
      ))}

      {lines.length > 0 ? <View style={[styles.rule, { backgroundColor: colors.border }]} /> : null}

      <View
        accessible
        accessibilityLabel={`${totalLabel}, ${loading ? 'loading' : (total ?? 'not available')}`}
        accessibilityLiveRegion="polite"
        style={styles.total}
      >
        <Text variant="bodyStrong" style={styles.totalLabel} importantForAccessibility="no">
          {totalLabel}
        </Text>
        {loading ? (
          <Skeleton width={120} height={32} radius={6} />
        ) : (
          // Never wraps: the figure steps down to fit
          <Text
            variant="display"
            color="primaryLight"
            align="right"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
            style={styles.totalValue}
            importantForAccessibility="no"
          >
            {total ?? UNKNOWN}
          </Text>
        )}
      </View>

      {note ? (
        <Text variant="caption" color="textSecondary" align="right" style={styles.note}>
          {note}
        </Text>
      ) : null}
    </HeroCard>
  );
}

const styles = StyleSheet.create({
  card: { padding: layout.heroPadding, gap: spacing.sm },
  line: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: spacing.md },
  lineLabel: { flexShrink: 1 },
  lineValue: { flexShrink: 0 },
  rule: { height: layout.hairline, marginVertical: spacing.xs },
  total: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: spacing.md },
  totalLabel: { flexShrink: 0 },
  totalValue: { flex: 1, minWidth: 0 },
  note: { marginTop: -spacing.xs },
});
