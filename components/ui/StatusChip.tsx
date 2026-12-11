import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { radii } from '@/constants/layout';
import { Text } from './Text';

export type StatusTone = 'success' | 'warning' | 'danger';

export interface StatusChipProps {
  /** The status word, as the user should read it ("Completed", "Pending", "Failed"). */
  label: string;
  tone: StatusTone;
}

/** Completed: success. Pending, processing, under review: warning. Failed, cancelled: danger. */
export function StatusChip({ label, tone }: StatusChipProps) {
  const { colors } = useTheme();
  const toneColor = colors[tone];
  const soft = tone === 'success' ? colors.successSoft : tone === 'danger' ? colors.dangerSoft : undefined;

  return (
    <View accessible accessibilityLabel={`Status: ${label}`} style={[styles.chip, soft ? { backgroundColor: soft } : null]}>
      {/* The warning tint is 14% of the warning token; there is no separate soft token for it. */}
      {soft ? null : <View style={[StyleSheet.absoluteFill, { backgroundColor: toneColor, opacity: 0.14 }]} />}
      <Text variant="captionStrong" style={{ color: toneColor }} importantForAccessibility="no">
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.full,
    overflow: 'hidden',
  },
});
