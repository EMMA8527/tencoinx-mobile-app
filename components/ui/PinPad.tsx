import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Delete, Fingerprint } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout } from '@/constants/layout';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export interface PinPadProps {
  /** The digits entered so far. The pad never stores, logs or echoes them. */
  value: string;
  onChange: (next: string) => void;
  /** Number of digits. Default 4. */
  length?: number;
  /** Ignore presses (a request is in flight). */
  disabled?: boolean;
  /** Shown under the dots in `danger`: "That PIN is wrong. 2 attempts left." */
  error?: string;
  /** Raise this number to shake the dots with an error haptic (a wrong PIN). */
  shakeSignal?: number;
  /** Adds the biometric key bottom left. */
  onBiometric?: () => void;
  biometricLabel?: string;
  testID?: string;
}

const DIGIT_ROWS: readonly (readonly string[])[] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
];

const KEY = 64;

/**
 * The custom keypad for the transaction PIN and PIN sign-in: four dots (14 rings in `borderStrong`, filled `primary`)
 * above a 3 x 4 grid of 64 pt circular keys in `surfaceLight`. Biometrics sit bottom left and delete bottom right.
 */
export function PinPad({
  value,
  onChange,
  length = 4,
  disabled = false,
  error,
  shakeSignal = 0,
  onBiometric,
  biometricLabel = 'Sign in with biometrics',
  testID,
}: PinPadProps) {
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();
  const shake = useRef(new Animated.Value(0)).current;
  const lastShake = useRef(shakeSignal);

  useEffect(() => {
    if (shakeSignal === lastShake.current) return;
    lastShake.current = shakeSignal;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    if (reduceMotion) return;
    Animated.sequence(
      [10, -10, 8, -8, 0].map((toValue) => Animated.timing(shake, { toValue, duration: 50, useNativeDriver: true })),
    ).start();
  }, [shakeSignal, reduceMotion, shake]);

  const press = (digit: string) => {
    if (disabled || value.length >= length) return;
    onChange(value + digit);
  };
  const erase = () => {
    if (disabled || value.length === 0) return;
    onChange(value.slice(0, -1));
  };

  const keyStyle = { backgroundColor: colors.surfaceLight, borderColor: colors.border };

  return (
    <View testID={testID} style={styles.root}>
      <Animated.View
        accessible
        accessibilityLabel={`${value.length} of ${length} digits entered`}
        style={[styles.dots, { transform: [{ translateX: shake }] }]}
      >
        {Array.from({ length }, (_, index) => {
          const filled = index < value.length;
          return (
            <View
              key={index}
              style={[
                styles.dot,
                {
                  backgroundColor: filled ? colors.primary : 'transparent',
                  borderColor: filled ? colors.primary : colors.borderStrong,
                },
              ]}
            />
          );
        })}
      </Animated.View>
      <View style={styles.errorSlot}>
        {error ? (
          <Text variant="caption" color="danger" align="center" accessibilityRole="alert" accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}
      </View>

      <View style={styles.grid}>
        {DIGIT_ROWS.map((row) => (
          <View key={row[0]} style={styles.row}>
            {row.map((digit) => (
              <PressableScale
                key={digit}
                accessibilityLabel={digit}
                disabled={disabled}
                onPress={() => press(digit)}
                contentStyle={[styles.key, keyStyle]}
              >
                <Text variant="title">{digit}</Text>
              </PressableScale>
            ))}
          </View>
        ))}
        <View style={styles.row}>
          {onBiometric ? (
            <PressableScale
              accessibilityLabel={biometricLabel}
              disabled={disabled}
              onPress={onBiometric}
              contentStyle={styles.key}
            >
              <Fingerprint size={28} color={colors.tint} strokeWidth={1.75} />
            </PressableScale>
          ) : (
            <View style={styles.keySpacer} />
          )}
          <PressableScale
            accessibilityLabel="0"
            disabled={disabled}
            onPress={() => press('0')}
            contentStyle={[styles.key, keyStyle]}
          >
            <Text variant="title">0</Text>
          </PressableScale>
          <PressableScale
            accessibilityLabel="Delete last digit"
            disabled={disabled || value.length === 0}
            onPress={erase}
            contentStyle={styles.key}
          >
            <Delete size={26} color={colors.textSecondary} strokeWidth={1.75} />
          </PressableScale>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center' },
  dots: { flexDirection: 'row', gap: 20, minHeight: layout.touchTarget, alignItems: 'center' },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 1.5 },
  // Reserved so the keys do not jump when an error appears
  errorSlot: { minHeight: 32, justifyContent: 'center', paddingHorizontal: layout.screenPadding },
  grid: { gap: 12, marginTop: 4 },
  row: { flexDirection: 'row', gap: 24, justifyContent: 'center' },
  key: {
    width: KEY,
    height: KEY,
    borderRadius: KEY / 2,
    borderWidth: layout.hairline,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  keySpacer: { width: KEY, height: KEY },
});
