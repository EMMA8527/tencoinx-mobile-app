import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii } from '@/constants/layout';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'text';
  /** Inline spinner replaces the label; the width stays the same and presses are ignored. */
  loading?: boolean;
  disabled?: boolean;
  /**
   * Looks disabled (40%) and is announced as disabled, but still takes the press. For a primary action that explains
   * what is missing when it is pressed too early (Create account).
   */
  dimmed?: boolean;
  /** A trailing 18 pt icon after the label, e.g. an arrow on "Continue". */
  icon?: LucideIcon;
  /** Fills the width of its container. Primary and secondary default to full width; text buttons hug. */
  fullWidth?: boolean;
  /** Accessibility label when it should differ from the visible label (e.g. "Send 5,000 naira"). */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Primary: gold fill, `onPrimary` label, 52 tall, radius 14, `primaryLight` while pressed.
 * Secondary: transparent with a `borderStrong` outline. Text: a `primaryLight` label only.
 */
export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  dimmed = false,
  icon: Icon,
  fullWidth,
  accessibilityLabel,
  style,
  testID,
}: ButtonProps) {
  const { colors } = useTheme();
  const [pressed, setPressed] = useState(false);
  const inactive = disabled || loading;
  const stretch = fullWidth ?? variant !== 'text';

  const background =
    variant === 'primary' ? (pressed ? colors.primaryLight : colors.primary) : 'transparent';
  const labelColor = variant === 'primary' ? 'onPrimary' : variant === 'text' ? 'primaryLight' : 'text';

  return (
    <PressableScale
      testID={testID}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ busy: loading, disabled: disabled || dimmed }}
      disabled={inactive}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[stretch ? styles.stretch : styles.hug, disabled || dimmed ? styles.disabled : null, style]}
      contentStyle={[
        styles.base,
        variant === 'text' ? styles.textVariant : null,
        {
          backgroundColor: background,
          borderColor: variant === 'secondary' ? colors.borderStrong : 'transparent',
          borderWidth: variant === 'secondary' ? layout.hairline : 0,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? colors.onPrimary : colors.primaryLight} />
      ) : (
        <View style={styles.content}>
          <Text variant="bodyStrong" color={labelColor} numberOfLines={1}>
            {label}
          </Text>
          {Icon ? <Icon size={18} color={colors[labelColor]} strokeWidth={1.75} /> : null}
        </View>
      )}
      {/* Keeps the width of the label while the spinner shows */}
      {loading ? (
        <View style={[styles.sizer, styles.content]}>
          <Text variant="bodyStrong" color={labelColor} numberOfLines={1}>
            {label}
          </Text>
          {Icon ? <View style={styles.iconSizer} /> : null}
        </View>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  stretch: { alignSelf: 'stretch' },
  hug: { alignSelf: 'flex-start' },
  disabled: { opacity: 0.4 },
  base: {
    minHeight: layout.buttonHeight,
    borderRadius: radii.button,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textVariant: { minHeight: layout.touchTarget, paddingHorizontal: 8 },
  content: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconSizer: { width: 18, height: 18 },
  sizer: { height: 0, opacity: 0, overflow: 'hidden' },
});
