import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import type { ThemeColorKey } from '@/constants/colors';
import { radii } from '@/constants/layout';
import { Text } from './Text';

export type StatusTone = 'success' | 'warning' | 'danger' | 'neutral';

export interface StatusChipProps {
  /** The status word, as the user should read it ("Completed", "Pending", "Failed"). */
  label: string;
  tone: StatusTone;
  /** A small mark before the word (the snowflake on "Frozen"). Decorative: the word carries the meaning. */
  icon?: LucideIcon;
}

/** `fill: null`: there is no soft warning token, so the chip draws 14% of the warning token itself. */
const TONES: Record<StatusTone, { ink: ThemeColorKey; fill: ThemeColorKey | null }> = {
  success: { ink: 'success', fill: 'successSoft' },
  danger: { ink: 'danger', fill: 'dangerSoft' },
  neutral: { ink: 'text', fill: 'surfaceLight' },
  warning: { ink: 'warning', fill: null },
};

/** Completed: success. Pending, processing, under review: warning. Failed: danger. Frozen, cancelled, expired: neutral. */
export function StatusChip({ label, tone, icon: Icon }: StatusChipProps) {
  const { colors } = useTheme();
  const { ink, fill } = TONES[tone];

  return (
    <View accessible accessibilityLabel={`Status: ${label}`} style={[styles.chip, fill ? { backgroundColor: colors[fill] } : null]}>
      {fill ? null : <View style={[StyleSheet.absoluteFill, { backgroundColor: colors[ink], opacity: 0.14 }]} />}
      {Icon ? <Icon size={12} color={colors[ink]} strokeWidth={2} /> : null}
      <Text variant="captionStrong" color={ink} importantForAccessibility="no">
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.full,
    overflow: 'hidden',
  },
});
