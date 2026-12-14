import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { ChevronDown, type LucideIcon } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout } from '@/constants/layout';
import {
  FIELD_ICON_GAP,
  FIELD_ICON_SIZE,
  FieldFrame,
  FieldLabel,
  FieldMessage,
  fieldStackStyle,
  spokenFieldLabel,
} from './FieldShell';
import { useFormFieldTarget } from './formFocus';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export interface SelectFieldProps {
  label: string;
  /** What is chosen, as text ("Nigeria"). Leave empty to show the placeholder. */
  value?: string;
  /** Shown while nothing is chosen: "Choose a country". An example, never the label. */
  placeholder?: string;
  /** Opens the picker (a sheet or a screen). The field holds no list itself. */
  onPress: () => void;
  required?: boolean;
  optional?: boolean;
  /** An 18 pt lucide icon at the left edge. */
  icon?: LucideIcon;
  /** Any node at the left edge instead of an icon (a flag, a coin logo). Wins over `icon`. */
  leading?: React.ReactNode;
  helper?: string;
  /** Danger border, message under the field, announced, and the form scrolls to it. */
  error?: string;
  /** Not choosable now. The field drops to 40% and `disabledReason` stays at full strength under it. */
  disabled?: boolean;
  /** What is true, in a neutral voice: "Not available for USD cards". Read as the field's hint. */
  disabledReason?: string;
  /** Called when a disabled field is tapped (a toast saying `disabledReason`). The field stays focusable for screen readers. */
  onPressDisabled?: () => void;
  containerStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Looks like a TextField and opens whatever the screen gives it: the value, a chevron, and a combobox role whose name
 * carries the value ("Country, Nigeria"). Use it for a pick from a list of more than six; fewer fit a ChoiceGroup.
 */
export function SelectField({
  label,
  value,
  placeholder,
  onPress,
  required,
  optional,
  icon: Icon,
  leading,
  helper,
  error,
  disabled = false,
  disabledReason,
  onPressDisabled,
  containerStyle,
  testID,
}: SelectFieldProps) {
  const { colors } = useTheme();
  const targetRef = useFormFieldTarget(Boolean(error));
  const hasValue = value !== undefined && value !== '';
  const note = disabled ? (disabledReason ?? helper) : helper;
  const spokenValue = hasValue ? value : (placeholder ?? 'nothing chosen');

  return (
    <View ref={targetRef} style={[fieldStackStyle, containerStyle]}>
      <FieldLabel label={label} required={required} optional={optional} />
      <PressableScale
        testID={testID}
        accessibilityRole="combobox"
        accessibilityLabel={`${spokenFieldLabel(label, required, optional)}, ${spokenValue}`}
        accessibilityHint={error ?? note}
        accessibilityState={{ disabled }}
        haptic={!disabled}
        onPress={disabled ? onPressDisabled : onPress}
      >
        <FieldFrame error={Boolean(error)} disabled={disabled}>
          {leading ? (
            <View style={styles.leading}>{leading}</View>
          ) : Icon ? (
            <View style={styles.leading}>
              <Icon size={FIELD_ICON_SIZE} color={colors.textSecondary} strokeWidth={1.75} />
            </View>
          ) : null}
          <Text variant="body" color={hasValue ? 'text' : 'textMuted'} numberOfLines={1} style={styles.value}>
            {hasValue ? value : (placeholder ?? '')}
          </Text>
          <ChevronDown size={FIELD_ICON_SIZE} color={colors.textSecondary} strokeWidth={1.75} />
        </FieldFrame>
      </PressableScale>
      <FieldMessage error={error} helper={note} />
    </View>
  );
}

const styles = StyleSheet.create({
  leading: { marginRight: FIELD_ICON_GAP, justifyContent: 'center', minHeight: layout.coinLogo },
  value: { flex: 1 },
});
