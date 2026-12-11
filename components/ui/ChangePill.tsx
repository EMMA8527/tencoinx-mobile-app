import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Triangle } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { Text } from './Text';
import { radii } from '@/constants/layout';

export interface ChangePillProps {
  /** Percentage change, e.g. 5.23 for +5.23%. `null` means unknown: renders nothing. */
  value: number | null;
  /** `pill`: soft filled badge (hero). `inline`: coloured text only (cards, split row). */
  variant?: 'pill' | 'inline';
  /** Window the change covers, spoken by screen readers, e.g. "24 hours". */
  window?: string;
}

const formatPercent = (value: number): string => `${Math.abs(value).toFixed(2)}%`;

/** Up and down moves: green or red, always paired with a triangle and a figure (colour is never the only signal). */
export function ChangePill({ value, variant = 'inline', window = '24 hours' }: ChangePillProps) {
  const { colors } = useTheme();
  if (value === null || !Number.isFinite(value)) return null;

  const up = value >= 0;
  const tone = up ? colors.success : colors.danger;
  const label = `${up ? 'Up' : 'Down'} ${formatPercent(value)} in ${window}`;

  return (
    <View
      accessible
      accessibilityLabel={label}
      style={[styles.row, variant === 'pill' ? [styles.pill, { backgroundColor: up ? colors.successSoft : colors.dangerSoft }] : null]}
    >
      {/* Rotate a wrapper, not the icon: a transform style on the svg itself does not apply on web */}
      <View style={up ? undefined : styles.flipped}>
        <Triangle size={variant === 'pill' ? 10 : 9} color={tone} fill={tone} strokeWidth={1.5} />
      </View>
      <Text variant="captionStrong" style={{ color: tone }} importantForAccessibility="no">
        {formatPercent(value)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radii.full, alignSelf: 'flex-start' },
  flipped: { transform: [{ rotate: '180deg' }] },
});
