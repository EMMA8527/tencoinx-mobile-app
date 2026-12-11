import React from 'react';
import { StyleSheet, View } from 'react-native';
import { CircleCheck, CircleX, Hourglass, List, RefreshCw, type LucideIcon } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii } from '@/constants/layout';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

/** The history's own status filter values, in the order the row shows them: everything, what is waiting, the outcomes. */
export type TransactionShortcut = 'all' | 'pending' | 'processing' | 'completed' | 'failed';

/** Counts are optional: with none, the badges are omitted and the row still works. */
export type TransactionShortcutCounts = Partial<Record<'pending' | 'processing' | 'failed', number>>;

export interface TransactionShortcutsProps {
  onSelect: (status: TransactionShortcut) => void;
  counts?: TransactionShortcutCounts;
}

const SHORTCUTS: readonly { key: TransactionShortcut; label: string; icon: LucideIcon }[] = [
  { key: 'all', label: 'All', icon: List },
  { key: 'pending', label: 'Pending', icon: Hourglass },
  { key: 'processing', label: 'In process', icon: RefreshCw },
  { key: 'completed', label: 'Successful', icon: CircleCheck },
  { key: 'failed', label: 'Failed', icon: CircleX },
];

/**
 * Five status filters into the transaction history. Icons are neutral; colour appears only on a count badge
 * (`warning` for Pending and In process, `danger` for Failed). Successful never gets one: nothing to act on.
 */
export function TransactionShortcuts({ onSelect, counts }: TransactionShortcutsProps) {
  const { colors } = useTheme();

  return (
    <View role="navigation" accessibilityLabel="Transactions by status" style={styles.row}>
      {SHORTCUTS.map(({ key, label, icon: Icon }) => {
        const count = key === 'pending' || key === 'processing' || key === 'failed' ? counts?.[key] : undefined;
        const badge = count !== undefined && count > 0 ? count : null;
        const tone = key === 'failed' ? 'danger' : 'warning';
        return (
          <PressableScale
            key={key}
            testID={`shortcut-${key}`}
            accessibilityLabel={badge === null ? label : `${label}, ${badge}`}
            onPress={() => onSelect(key)}
            style={styles.slot}
            contentStyle={[styles.tile, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <Icon size={18} color={colors.textSecondary} strokeWidth={1.75} />
            {/* The tab-bar label size (10): "Successful" is the longest word and must fit a fifth of the row at 375 pt, where
                RN web cannot shrink text to fit. It is still read in full by screen readers. */}
            <Text variant="tab" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} align="center">
              {label}
            </Text>
            {badge !== null ? (
              // Opaque `surface` under the wash, so the badge reads clearly where it overlaps the tile border
              <View
                style={[styles.badge, { backgroundColor: colors.surface, borderColor: colors.border }]}
                importantForAccessibility="no"
              >
                <View
                  style={[
                    StyleSheet.absoluteFill,
                    { backgroundColor: tone === 'danger' ? colors.dangerSoft : colors.primarySoft },
                  ]}
                />
                <Text variant="tab" tabular style={{ color: colors[tone], fontWeight: '700' }}>
                  {badge > 99 ? '99+' : String(badge)}
                </Text>
              </View>
            ) : null}
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: layout.rowGap },
  slot: { flex: 1, minWidth: 0 },
  tile: {
    minHeight: 56,
    borderRadius: radii.tile,
    borderWidth: layout.hairline,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 2,
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -4,
    minWidth: 18,
    height: 16,
    paddingHorizontal: 4,
    borderRadius: radii.full,
    borderWidth: layout.hairline,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
