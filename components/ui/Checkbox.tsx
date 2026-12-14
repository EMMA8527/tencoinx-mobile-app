import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Check } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, spacing } from '@/constants/layout';
import { FieldMessage } from './FieldShell';
import { useFormFieldTarget } from './formFocus';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

/** An action a screen reader offers on the row, for the links inside the label ("Open Terms and Conditions"). */
export interface CheckboxLinkAction {
  /** Unique within the row: "terms". */
  name: string;
  label: string;
  onPress: () => void;
}

interface CheckboxBaseProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Shown under the row in `danger` and announced ("Accept the Terms and Conditions to continue."); the box gets a `danger` edge. */
  error?: string;
  disabled?: boolean;
  /** Called when a disabled row is tapped (a toast saying why). */
  onPressDisabled?: () => void;
  /** One action per link in the label, so a screen reader user can open them without touching the text. */
  linkActions?: readonly CheckboxLinkAction[];
  containerStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

export type CheckboxProps = CheckboxBaseProps &
  (
    | { label: string; accessibilityLabel?: string }
    /** A label with links: pass `accessibilityLabel` with the full sentence, because the visible text is split. */
    | { label: React.ReactNode; accessibilityLabel: string }
  );

/** The box is 20 with a 6 radius and a 1.5 edge (DESIGN.md, CreateAccountForm). The radius has no layout token. */
const BOX = 20;
const BOX_RADIUS = 6;

/**
 * A 20 pt box with a label. The whole row is the target (at least 44 tall). Checked fills the box with `tint` and
 * draws the check in `onPrimary`. Put links in the label with `CheckboxLink`.
 */
export function Checkbox({
  checked,
  onChange,
  label,
  accessibilityLabel,
  error,
  disabled = false,
  onPressDisabled,
  linkActions,
  containerStyle,
  testID,
}: CheckboxProps) {
  const { colors } = useTheme();
  const targetRef = useFormFieldTarget(Boolean(error));
  const spoken = accessibilityLabel ?? (typeof label === 'string' ? label : '');

  return (
    <View ref={targetRef} style={[styles.root, containerStyle]}>
      <PressableScale
        testID={testID}
        accessibilityRole="checkbox"
        accessibilityLabel={spoken}
        accessibilityHint={error}
        accessibilityState={{ checked, disabled }}
        accessibilityActions={linkActions?.map((action) => ({ name: action.name, label: action.label }))}
        onAccessibilityAction={(event) => linkActions?.find((a) => a.name === event.nativeEvent.actionName)?.onPress()}
        haptic={!disabled}
        onPress={disabled ? onPressDisabled : () => onChange(!checked)}
        contentStyle={[styles.row, disabled ? styles.disabled : null]}
      >
        <View
          style={[
            styles.box,
            {
              backgroundColor: checked ? colors.tint : colors.inputBg,
              borderColor: error ? colors.danger : checked ? colors.tint : colors.borderStrong,
            },
          ]}
        >
          {checked ? <Check size={14} color={colors.onPrimary} strokeWidth={3} /> : null}
        </View>
        <Text variant="body" style={styles.label}>
          {label}
        </Text>
      </PressableScale>
      <View style={styles.message}>
        <FieldMessage error={error} />
      </View>
    </View>
  );
}

export interface CheckboxLinkProps {
  children: string;
  onPress: () => void;
}

/** An underlined `primaryLight` link inside a Checkbox label: `I agree to the <CheckboxLink ...>Terms</CheckboxLink>`. */
export function CheckboxLink({ children, onPress }: CheckboxLinkProps) {
  return (
    <Text variant="bodyStrong" color="primaryLight" accessibilityRole="link" onPress={onPress} style={styles.link}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  root: { gap: 0 },
  row: {
    minHeight: layout.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  box: {
    width: BOX,
    height: BOX,
    borderRadius: BOX_RADIUS,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { flex: 1 },
  link: { textDecorationLine: 'underline' },
  // Lines up with the label, past the box and its gap
  message: { paddingLeft: BOX + spacing.md },
  disabled: { opacity: 0.4 },
});
