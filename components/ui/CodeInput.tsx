import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii, spacing } from '@/constants/layout';
import { typography } from '@/constants/typography';
import { Button } from './Button';
import { Text } from './Text';

export interface CodeResend {
  /** When a new code may be asked for, in ms since epoch (`Date.now() + 60_000` after each send). Null: now. */
  availableAt: number | null;
  onResend: () => void;
  /** The resend request is running. */
  sending?: boolean;
}

export interface CodeInputProps {
  /** Digits only. Keep it in component state; never log it. */
  value: string;
  onChange: (value: string) => void;
  /** The last digit went in, typed, pasted or filled from the SMS. */
  onComplete?: (code: string) => void;
  /** Default 6. */
  length?: number;
  /** Shown above the boxes and read by screen readers. */
  label?: string;
  /** The server's message. Shown under the boxes and announced. */
  error?: string | null;
  disabled?: boolean;
  autoFocus?: boolean;
  /** Adds the "Resend code" row with its countdown. */
  resend?: CodeResend;
  testID?: string;
}

/** One-time code entry: one real input under drawn boxes, so paste and SMS autofill work everywhere. */
export function CodeInput({
  value,
  onChange,
  onComplete,
  length = 6,
  label = 'Verification code',
  error,
  disabled = false,
  autoFocus = false,
  resend,
  testID,
}: CodeInputProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!error) return;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    // Android and web announce the live region below
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(error);
  }, [error]);

  const change = (text: string) => {
    // No `maxLength` on the input: it would cut a pasted "123 456" before the space is removed
    const next = text.replace(/\D/g, '').slice(0, length);
    if (next === value) return;
    onChange(next);
    if (next.length === length) onComplete?.(next);
  };

  const activeIndex = Math.min(value.length, length - 1);

  return (
    <View style={styles.wrap}>
      <Text variant="bodyStrong" importantForAccessibility="no">
        {label}
      </Text>
      <View style={disabled ? styles.disabled : null}>
        <View style={styles.boxes} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          {Array.from({ length }, (_unused, index) => {
            const active = focused && index === activeIndex;
            const borderColor = error ? colors.danger : active ? colors.tint : colors.borderStrong;
            return (
              <View
                key={index}
                style={[styles.box, { backgroundColor: colors.inputBg, borderColor }, active ? styles.boxActive : null]}
              >
                <Text variant="title" tabular>
                  {value[index] ?? ''}
                </Text>
              </View>
            );
          })}
        </View>
        <TextInput
          testID={testID}
          value={value}
          onChangeText={change}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          editable={!disabled}
          autoFocus={autoFocus}
          accessibilityLabel={`${label}, ${length} digits`}
          accessibilityHint={error ?? undefined}
          inputMode="numeric"
          textContentType="oneTimeCode"
          autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'}
          caretHidden
          selectionColor="transparent"
          style={[StyleSheet.absoluteFill, typography.section, styles.input]}
        />
      </View>
      {error ? (
        <Text variant="caption" color="danger" accessibilityRole="alert" accessibilityLiveRegion="assertive">
          {error}
        </Text>
      ) : null}
      {resend ? <ResendRow {...resend} testID={testID ? `${testID}-resend` : undefined} /> : null}
    </View>
  );
}

function ResendRow({ availableAt, onResend, sending = false, testID }: CodeResend & { testID?: string }) {
  const secondsLeft = useSecondsUntil(availableAt);
  if (secondsLeft > 0) {
    const clock = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`;
    return (
      <View style={styles.resend}>
        <Text color="textSecondary" tabular accessibilityLabel={`You can ask for a new code in ${secondsLeft} seconds`}>
          Resend code in {clock}
        </Text>
      </View>
    );
  }
  return (
    <View style={styles.resend}>
      <Text color="textSecondary">{"Didn't get it?"}</Text>
      <Button label="Resend code" variant="text" onPress={onResend} loading={sending} testID={testID} />
    </View>
  );
}

/** Counts against the clock, not by ticks, so it is right after the app was in the background. */
function useSecondsUntil(timestamp: number | null): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setNow(Date.now());
    if (timestamp === null || timestamp <= Date.now()) return undefined;
    const timer = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= timestamp) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [timestamp]);
  return timestamp === null ? 0 : Math.max(0, Math.ceil((timestamp - now) / 1000));
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  disabled: { opacity: 0.4 },
  boxes: { flexDirection: 'row', gap: spacing.sm },
  box: {
    flex: 1,
    maxWidth: layout.listRowHeight,
    height: layout.inputHeight,
    borderRadius: radii.input,
    borderWidth: layout.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxActive: { borderWidth: 1.5 },
  // Over the boxes and invisible, but a real target for taps, long-press paste and autofill
  input: { color: 'transparent', backgroundColor: 'transparent', outlineStyle: 'solid', outlineWidth: 0, padding: 0 },
  resend: { minHeight: layout.touchTarget, flexDirection: 'row', alignItems: 'center' },
});
