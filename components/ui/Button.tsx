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
  /** Before the label (the share mark on "Share invitation"). */
  icon?: LucideIcon;
  /** After the label (the arrow on "Continue" at sign-up). */
  trailingIcon?: LucideIcon;
  /** Inline spinner replaces the label; the width stays the same and presses are ignored. */
  loading?: boolean;
  disabled?: boolean;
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
  icon: Icon,
  trailingIcon: TrailingIcon,
  loading = false,
  disabled = false,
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
      accessibilityState={{ busy: loading }}
      disabled={inactive}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[stretch ? styles.stretch : styles.hug, disabled ? styles.disabled : null, style]}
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
        <View style={styles.label}>
          {Icon ? <Icon size={18} color={colors[labelColor]} strokeWidth={1.75} /> : null}
          <Text variant="bodyStrong" color={labelColor} numberOfLines={1}>
            {label}
          </Text>
          {TrailingIcon ? <TrailingIcon size={18} color={colors[labelColor]} strokeWidth={1.75} /> : null}
        </View>
      )}
      {/* Keeps the width of the label while the spinner shows */}
      {loading ? (
        <View style={styles.sizer}>
          <Text variant="bodyStrong" color={labelColor} numberOfLines={1}>
            {label}
          </Text>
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
  label: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  textVariant: { minHeight: layout.touchTarget, paddingHorizontal: 8 },
  sizer: { height: 0, opacity: 0, overflow: 'hidden' },
});
