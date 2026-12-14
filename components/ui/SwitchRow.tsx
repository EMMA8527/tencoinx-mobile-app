import React from 'react';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, spacing } from '@/constants/layout';
import { IconWell } from './IconWell';
import { PressableScale } from './PressableScale';
import { SwitchMark } from './SwitchMark';
import { Text } from './Text';

export interface SwitchRowProps {
  /** What it turns on, as a noun phrase: "Activation help", "Biometric sign-in". */
  title: string;
  /** One line on what changes: "Get help setting up your card when it arrives." */
  description?: string;
  /** A 32 pt neutral icon well at the left. */
  icon?: LucideIcon;
  value: boolean;
  onValueChange: (value: boolean) => void;
  /** Not changeable now. The row drops to 40% but `disabledReason` stays at full strength under the description. */
  disabled?: boolean;
  /** What is true, neutral: "Turn on notifications in Settings first." Replaces the description's role as the row's hint. */
  disabledReason?: string;
  /** Called when a disabled row is tapped (a toast saying `disabledReason`). The row stays focusable for screen readers. */
  onPressDisabled?: () => void;
  /** A change is being saved: a spinner replaces the switch, the row ignores presses and reports `busy`. */
  busy?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * A setting row: title, description and a switch, at least 56 tall; the whole row is the target. It is a `switch` for
 * screen readers, named by its title and described by the description (or the disabled reason).
 */
export function SwitchRow({
  title,
  description,
  icon,
  value,
  onValueChange,
  disabled = false,
  disabledReason,
  onPressDisabled,
  busy = false,
  containerStyle,
  testID,
}: SwitchRowProps) {
  const { colors } = useTheme();
  const inactive = disabled || busy;
  const hint = disabled ? (disabledReason ?? description) : description;

  return (
    <PressableScale
      testID={testID}
      accessibilityRole="switch"
      accessibilityLabel={title}
      accessibilityHint={hint}
      accessibilityState={{ checked: value, disabled, busy }}
      haptic={!inactive}
      onPress={disabled ? onPressDisabled : busy ? undefined : () => onValueChange(!value)}
      style={containerStyle}
      contentStyle={styles.row}
    >
      <View style={styles.top}>
        <View style={[styles.main, disabled ? styles.dim : null]}>
          {icon ? <IconWell icon={icon} /> : null}
          <View style={styles.copy}>
            <Text variant="bodyStrong">{title}</Text>
            {description ? (
              <Text variant="caption" color="textSecondary">
                {description}
              </Text>
            ) : null}
          </View>
        </View>
        <View style={[styles.control, disabled ? styles.dim : null]} pointerEvents="none">
          {busy ? (
            <ActivityIndicator color={colors.tint} />
          ) : (
            <SwitchMark on={value} />
          )}
        </View>
      </View>
      {/* The reason is information, not decoration: it stays at full strength while the rest dims */}
      {disabled && disabledReason ? (
        <Text variant="caption" color="textSecondary">
          {disabledReason}
        </Text>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: layout.listRowHeight, justifyContent: 'center', gap: spacing.xs, paddingVertical: spacing.sm },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  copy: { flex: 1, gap: 2 },
  control: { minWidth: layout.touchTarget, alignItems: 'flex-end', justifyContent: 'center' },
  dim: { opacity: 0.4 },
});
