import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Check, Copy } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii } from '@/constants/layout';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

/** How long the copy icon shows its check. */
export const COPIED_FEEDBACK_MS = 2000;

/**
 * Copy `value` to the clipboard and report it: `copied` is true for 2 s, and screen readers hear `message`.
 * A failed copy shows no check and says so; it never fails silently. The value is never logged.
 */
export function useCopyFeedback(value: string, message: string = 'Copied') {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  /** Resolves true when the text reached the clipboard. */
  const copy = useCallback(async (): Promise<boolean> => {
    try {
      await Clipboard.setStringAsync(value);
    } catch {
      AccessibilityInfo.announceForAccessibility("Couldn't copy. Try again.");
      return false;
    }
    AccessibilityInfo.announceForAccessibility(message);
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), COPIED_FEEDBACK_MS);
    return true;
  }, [message, value]);

  return { copied, copy };
}

export interface CopyButtonProps {
  value: string;
  /** Says what it copies: "Copy referral code", "Copy transaction ID". */
  label: string;
  /** What screen readers hear after a copy. Defaults to "Copied". */
  copiedMessage?: string;
  onCopied?: () => void;
  testID?: string;
}

/** The 44 x 44 copy icon: turns into a `success` check for 2 s. Used inside CopyField and DetailRows. */
export function CopyButton({ value, label, copiedMessage, onCopied, testID }: CopyButtonProps) {
  const { colors } = useTheme();
  const { copied, copy } = useCopyFeedback(value, copiedMessage);

  const handlePress = useCallback(() => {
    void copy().then((ok) => {
      if (ok) onCopied?.();
    });
  }, [copy, onCopied]);

  return (
    <PressableScale
      testID={testID}
      accessibilityLabel={copied ? 'Copied' : label}
      onPress={handlePress}
      hitSlop={{ top: 2, bottom: 2 }}
      style={styles.button}
    >
      {copied ? (
        <Check size={18} color={colors.success} strokeWidth={2} />
      ) : (
        <Copy size={18} color={colors.textSecondary} strokeWidth={1.75} />
      )}
    </PressableScale>
  );
}

export interface CopyFieldProps {
  /** The text to show and copy. */
  value: string;
  /** Says what it copies: "Copy referral code". Required: the icon has no visible word. */
  copyLabel: string;
  /** `code`: short, `figure` type with tracking, read letter by letter. `link`: `body`, cut in the middle when long. */
  variant?: 'code' | 'link';
  /** What screen readers hear after a copy. Defaults to "Copied". */
  copiedMessage?: string;
  onCopied?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** A read-only field with a copy button inside: 40 tall, `inputBg`, a `borderStrong` edge. */
export function CopyField({ value, copyLabel, variant = 'code', copiedMessage, onCopied, style, testID }: CopyFieldProps) {
  const { colors } = useTheme();
  const isCode = variant === 'code';

  return (
    <View
      testID={testID}
      style={[styles.field, { backgroundColor: colors.inputBg, borderColor: colors.borderStrong }, style]}
    >
      <Text
        variant={isCode ? 'figure' : 'body'}
        numberOfLines={1}
        // Links keep their host and the end of the path: the middle is what gives way
        ellipsizeMode={isCode ? 'tail' : 'middle'}
        style={[styles.value, isCode ? styles.codeTracking : null]}
        // "T X 8 2 4 6": a code is read character by character
        accessibilityLabel={isCode ? Array.from(value).join(' ') : value}
      >
        {value}
      </Text>
      <CopyButton value={value} label={copyLabel} copiedMessage={copiedMessage} onCopied={onCopied} />
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
    paddingLeft: layout.cardPadding,
    borderRadius: radii.tile,
    borderWidth: layout.hairline,
    minWidth: 0,
  },
  value: { flex: 1, minWidth: 0 },
  codeTracking: { letterSpacing: 1 },
  // 44 wide, 40 drawn tall inside the field; the hit area reaches 44 vertically
  button: { width: layout.touchTarget, height: 40, alignItems: 'center', justifyContent: 'center' },
});
