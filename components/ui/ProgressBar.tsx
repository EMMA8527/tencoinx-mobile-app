import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import type { ThemeColorKey } from '@/constants/colors';
import { radii } from '@/constants/layout';
import { Text } from './Text';

export type ProgressTone = 'gold' | 'success' | 'danger';

export interface ProgressBarProps {
  /** Progress so far, in the same unit as `max`. Clamped to 0..max. */
  value: number;
  /** The total. Defaults to 100 (a percentage). A `max` of 0 or less draws an empty bar. */
  max?: number;
  /** What is measured: "Daily limit", "Verification". Spoken, and shown above the bar when `showLabel` is on. */
  label: string;
  /** The figures in words, already formatted: "₦120,000 of ₦500,000 used". Shown on the right and spoken. */
  valueText?: string;
  /** Show `label` (and `valueText`) as a line above the bar. Off: the bar alone, still labelled for screen readers. */
  showLabel?: boolean;
  /** `gold` is the default; `danger` for a limit that is nearly used up. The value text carries the meaning too. */
  tone?: ProgressTone;
  testID?: string;
}

const FILL_COLOR: Record<ProgressTone, ThemeColorKey> = { gold: 'tint', success: 'success', danger: 'danger' };
const FILL_MS = 400;

/** Fraction filled, 0..1. NaN, negatives and a missing total all give 0. */
export function progressFraction(value: number, max: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(max) || max <= 0) return 0;
  return Math.min(1, Math.max(0, value / max));
}

/** A 6 pt track with a gold fill. The fill eases in on mount and on change unless reduce motion is on. */
export function ProgressBar({ value, max = 100, label, valueText, showLabel = true, tone = 'gold', testID }: ProgressBarProps) {
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();
  const fraction = progressFraction(value, max);
  const [trackWidth, setTrackWidth] = useState(0);
  const filled = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      filled.setValue(fraction);
      return undefined;
    }
    const animation = Animated.timing(filled, {
      toValue: fraction,
      duration: FILL_MS,
      easing: Easing.out(Easing.quad),
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [fraction, filled, reduceMotion]);

  const onLayout = (event: LayoutChangeEvent) => setTrackWidth(event.nativeEvent.layout.width);
  const width = filled.interpolate({ inputRange: [0, 1], outputRange: [0, trackWidth] });
  const now = Math.round(fraction * 100);

  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now, text: valueText ?? `${now} percent` }}
      style={styles.root}
    >
      {showLabel ? (
        <View style={styles.labels} importantForAccessibility="no-hide-descendants">
          <Text variant="body" color="textSecondary" numberOfLines={1} style={styles.label}>
            {label}
          </Text>
          {valueText ? (
            <Text variant="bodyStrong" tabular numberOfLines={1} style={styles.valueText}>
              {valueText}
            </Text>
          ) : null}
        </View>
      ) : null}
      <View onLayout={onLayout} style={[styles.track, { backgroundColor: colors.surfaceLight }]}>
        <Animated.View style={[styles.fill, { width, backgroundColor: colors[FILL_COLOR[tone]] }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 6 },
  labels: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 },
  label: { flexShrink: 1 },
  valueText: { flexShrink: 0, maxWidth: '65%' },
  track: { height: 6, borderRadius: radii.full, overflow: 'hidden' },
  fill: { height: 6, borderRadius: radii.full },
});
