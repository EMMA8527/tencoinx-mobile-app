import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii } from '@/constants/layout';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export interface SectionHeaderProps {
  title: string;
  /** LIVE badge: real-time data only. */
  live?: boolean;
  /** Shows "View all" with a chevron on the right. */
  onViewAll?: () => void;
  /** Screen-reader label for View all, e.g. "View all market prices". */
  viewAllLabel?: string;
}

export function SectionHeader({ title, live = false, onViewAll, viewAllLabel }: SectionHeaderProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.row}>
      <View style={styles.titleRow}>
        <Text variant="section" accessibilityRole="header">
          {title}
        </Text>
        {live ? (
          <View accessible accessibilityLabel="Live prices" style={[styles.live, { backgroundColor: colors.success }]}>
            {/* `background` on the success fill: 9.5:1 in dark, 4.9:1 in light (white on the dark-mode green is only 2.2:1) */}
            <Text variant="tab" color="background" style={styles.liveText} importantForAccessibility="no">
              LIVE
            </Text>
          </View>
        ) : null}
      </View>
      {onViewAll ? (
        <PressableScale
          accessibilityLabel={viewAllLabel ?? `View all ${title.toLowerCase()}`}
          onPress={onViewAll}
          style={styles.viewAll}
        >
          <View style={styles.viewAllInner}>
            <Text variant="bodyStrong" color="primaryLight">
              View all
            </Text>
            <ChevronRight size={16} color={colors.primaryLight} strokeWidth={1.75} />
          </View>
        </PressableScale>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: layout.touchTarget,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 },
  live: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radii.full },
  // 10 pt bold uppercase, as the LIVE and NEW badges are in DESIGN.md section 3
  liveText: { letterSpacing: 0.4, fontWeight: '700' },
  viewAll: { minHeight: layout.touchTarget, justifyContent: 'center', paddingLeft: 8 },
  viewAllInner: { flexDirection: 'row', alignItems: 'center', gap: 2 },
});
