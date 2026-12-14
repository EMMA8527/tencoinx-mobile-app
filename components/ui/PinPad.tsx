import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, ActivityIndicator, Animated, Platform, StyleSheet, View } from 'react-native';
import { Delete, Fingerprint, ScanFace } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/contexts/ThemeContext';
import { radii, spacing } from '@/constants/layout';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import type { BiometricKind } from '@/utils/biometric';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export interface PinPadProps {
  /** The digits so far. Keep them in component state only; never log or store them. */
  value: string;
  onChange: (value: string) => void;
  /** The last digit went in. Clear `value` once you have used it. */
  onComplete?: (pin: string) => void;
  /** Default 4. */
  length?: number;
  /** Above the dots: "Enter your PIN". */
  title?: string;
  /**
   * The server's message ("Incorrect transaction PIN"). Setting it shakes the dots, buzzes and is announced. Set it
   * back to null when the next attempt starts, so the same message counts again.
   */
  error?: string | null;
  /** A request is running: the keys are off and `busyLabel` shows. */
  busy?: boolean;
  busyLabel?: string;
  /** Locked out or already used: the keys are off. Say why in `error`. */
  disabled?: boolean;
  /** Adds the biometric key, bottom left. `label` is the phone's own name for it ("Face ID"). */
  biometric?: { label: string; kind: BiometricKind; onPress: () => void };
  testID?: string;
}

const DIGIT_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
] as const;
const KEY_SIZE = 64;
const DOT_SIZE = 14;
const SHAKE_STEP_MS = 50;

/** PIN dots and the app's own keypad, so the system keyboard never sees the digits. */
export function PinPad({
  value,
  onChange,
  onComplete,
  length = 4,
  title,
  error,
  busy = false,
  busyLabel = 'Checking your PIN',
  disabled = false,
  biometric,
  testID,
}: PinPadProps) {
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();
  const shake = useRef(new Animated.Value(0)).current;
  const off = busy || disabled;

  // Two taps can land before the next render; the ref makes sure neither digit is lost or the PIN completed twice.
  // Synced on every render, not on `value`: an owner that clears in the same batch leaves `value` unchanged.
  const digits = useRef(value);
  useEffect(() => {
    digits.current = value;
  });

  const reduceMotionRef = useRef(reduceMotion);
  useEffect(() => {
    reduceMotionRef.current = reduceMotion;
  }, [reduceMotion]);

  useEffect(() => {
    if (!error) return;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    // Android and web announce the live region below
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(error);
    if (reduceMotionRef.current) return;
    Animated.sequence(
      [10, -10, 10, -10, 0].map((toValue) =>
        Animated.timing(shake, { toValue, duration: SHAKE_STEP_MS, useNativeDriver: true }),
      ),
    ).start();
  }, [error, shake]);

  const press = (digit: string) => {
    if (off || digits.current.length >= length) return;
    const next = digits.current + digit;
    digits.current = next;
    onChange(next);
    if (next.length === length) onComplete?.(next);
  };

  const remove = () => {
    if (off || digits.current.length === 0) return;
    digits.current = digits.current.slice(0, -1);
    onChange(digits.current);
  };

  const digitKey = (digit: string) => (
    <PressableScale
      key={digit}
      accessibilityLabel={digit}
      disabled={off}
      onPress={() => press(digit)}
      contentStyle={[styles.key, { backgroundColor: colors.surfaceLight }]}
      testID={testID ? `${testID}-${digit}` : undefined}
    >
      <Text variant="title" tabular>
        {digit}
      </Text>
    </PressableScale>
  );

  const BiometricIcon = biometric?.kind === 'face' ? ScanFace : Fingerprint;

  return (
    <View style={styles.wrap} testID={testID}>
      {title ? (
        <Text variant="headline" align="center">
          {title}
        </Text>
      ) : null}
      <Animated.View
        accessible
        accessibilityRole="image"
        accessibilityLabel={`${value.length} of ${length} digits entered`}
        accessibilityLiveRegion="polite"
        style={[styles.dots, { transform: [{ translateX: shake }] }]}
      >
        {Array.from({ length }, (_unused, index) => {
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

      {/* One fixed line for busy and error, so the keys never move under a finger */}
      <View style={styles.status}>
        {busy ? (
          <View accessible accessibilityLiveRegion="polite" accessibilityLabel={busyLabel} style={styles.busy}>
            <ActivityIndicator size="small" color={colors.tint} />
            <Text variant="caption" color="textSecondary">
              {busyLabel}
            </Text>
          </View>
        ) : error ? (
          <Text variant="caption" color="danger" align="center" accessibilityRole="alert" accessibilityLiveRegion="assertive">
            {error}
          </Text>
        ) : null}
      </View>

      <View style={[styles.keys, off ? styles.off : null]}>
        {DIGIT_ROWS.map((row) => (
          <View key={row[0]} style={styles.row}>
            {row.map(digitKey)}
          </View>
        ))}
        <View style={styles.row}>
          {biometric ? (
            <PressableScale
              accessibilityLabel={`Use ${biometric.label}`}
              disabled={off}
              onPress={biometric.onPress}
              contentStyle={styles.key}
              testID={testID ? `${testID}-biometric` : undefined}
            >
              <BiometricIcon size={24} color={colors.tint} strokeWidth={1.75} />
            </PressableScale>
          ) : (
            <View style={styles.key} />
          )}
          {digitKey('0')}
          <PressableScale
            accessibilityLabel="Delete last digit"
            disabled={off || value.length === 0}
            onPress={remove}
            contentStyle={styles.key}
            testID={testID ? `${testID}-delete` : undefined}
          >
            <Delete size={24} color={value.length === 0 ? colors.textMuted : colors.text} strokeWidth={1.75} />
          </PressableScale>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: spacing.md },
  dots: { flexDirection: 'row', gap: spacing.lg, paddingTop: spacing.sm },
  dot: { width: DOT_SIZE, height: DOT_SIZE, borderRadius: radii.full, borderWidth: 1.5 },
  status: { minHeight: spacing.xxxl, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.lg },
  busy: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  keys: { gap: spacing.md },
  off: { opacity: 0.4 },
  row: { flexDirection: 'row', gap: spacing.xxl },
  key: { width: KEY_SIZE, height: KEY_SIZE, borderRadius: radii.full, alignItems: 'center', justifyContent: 'center' },
});
