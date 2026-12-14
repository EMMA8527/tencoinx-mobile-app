import React, { useEffect } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii, spacing } from '@/constants/layout';
import { typography } from '@/constants/typography';
import { Text } from './Text';

/**
 * The parts every form field shares: label, frame, message line. TextField, SelectField, PhoneField and AmountField are
 * built from these so a label, a border and an error look and read the same everywhere (DESIGN.md section 8, Input).
 */

/** The `body` role's numbers, for TextInput (which needs them as plain style values, not a Text variant). */
export const BODY_FONT_SIZE = typography.body.fontSize ?? 13;
export const BODY_LINE_HEIGHT = typography.body.lineHeight ?? 18;
export const BODY_FONT_WEIGHT = typography.body.fontWeight ?? '400';

/** Vertical padding that centres a 13 pt, 18 pt-line `body` value in the 48 pt field. */
export const FIELD_VERTICAL_PADDING = (layout.inputHeight - BODY_LINE_HEIGHT) / 2;
/** Horizontal padding inside a field, and the 18 pt leading icon with its gap. */
export const FIELD_PADDING = spacing.md;
export const FIELD_ICON_SIZE = 18;
export const FIELD_ICON_GAP = 10;

export interface FieldLabelProps {
  label: string;
  /** Adds a `danger` asterisk (decoration: the control itself says "required"). */
  required?: boolean;
  /** Adds "(Optional)" in `textSecondary`. */
  optional?: boolean;
}

export function FieldLabel({ label, required, optional }: FieldLabelProps) {
  return (
    <Text variant="bodyStrong" importantForAccessibility="no" accessibilityElementsHidden>
      {label}
      {required ? (
        <Text variant="bodyStrong" color="danger">
          {' *'}
        </Text>
      ) : null}
      {optional ? (
        <Text variant="body" color="textSecondary">
          {' (Optional)'}
        </Text>
      ) : null}
    </Text>
  );
}

/** The name a screen reader speaks for the control: the label plus whether it is required or optional. */
export function spokenFieldLabel(label: string, required?: boolean, optional?: boolean): string {
  if (required) return `${label}, required`;
  if (optional) return `${label}, optional`;
  return label;
}

/** Says the error out loud when it appears or changes. Android announces the live region; iOS needs the announcement. */
export function useAnnounceError(error: string | undefined): void {
  useEffect(() => {
    if (error && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(error);
  }, [error]);
}

export interface FieldMessageProps {
  /** Takes the line over from the helper while it is set. */
  error?: string;
  helper?: string;
  align?: 'left' | 'center';
  testID?: string;
}

/** The line under a field: an error in `danger` (announced), else the helper in `textSecondary`. Nothing when both are empty. */
export function FieldMessage({ error, helper, align, testID }: FieldMessageProps) {
  useAnnounceError(error);
  if (error) {
    return (
      <Text
        testID={testID}
        variant="caption"
        color="danger"
        align={align}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
      >
        {error}
      </Text>
    );
  }
  if (helper) {
    return (
      <Text testID={testID} variant="caption" color="textSecondary" align={align}>
        {helper}
      </Text>
    );
  }
  return null;
}

export interface FieldFrameProps {
  focused?: boolean;
  error?: boolean;
  /** Read-only fields drop to a `surfaceLight` fill and a hairline `border`: shown, not editable. */
  readOnly?: boolean;
  /** 40% opacity. */
  disabled?: boolean;
  /** Grows past 48 for a multiline field. */
  minHeight?: number;
  alignTop?: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/**
 * The 48 tall box: `inputBg`, a 1 pt `borderStrong` edge, radius 12. Focus and error draw a 1.5 pt ring over the edge
 * (`tint` and `danger`), so nothing moves when the state changes.
 */
export function FieldFrame({
  focused = false,
  error = false,
  readOnly = false,
  disabled = false,
  minHeight = layout.inputHeight,
  alignTop = false,
  style,
  children,
}: FieldFrameProps) {
  const { colors } = useTheme();
  const ring = error ? colors.danger : focused && !readOnly ? colors.tint : null;

  return (
    <View
      style={[
        styles.frame,
        {
          minHeight,
          alignItems: alignTop ? 'flex-start' : 'center',
          backgroundColor: readOnly ? colors.surfaceLight : colors.inputBg,
          borderColor: readOnly ? colors.border : colors.borderStrong,
        },
        disabled ? styles.disabled : null,
        style,
      ]}
    >
      {children}
      {ring ? <View pointerEvents="none" style={[styles.ring, { borderColor: ring }]} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    flexDirection: 'row',
    borderWidth: layout.hairline,
    borderRadius: radii.input,
    paddingHorizontal: FIELD_PADDING,
  },
  // Sits on the outer edge of the 1 pt border and is 1.5 wide, so it covers the border and adds half a point inside
  ring: {
    position: 'absolute',
    top: -layout.hairline,
    left: -layout.hairline,
    right: -layout.hairline,
    bottom: -layout.hairline,
    borderWidth: 1.5,
    borderRadius: radii.input,
  },
  disabled: { opacity: 0.4 },
});

/** Gap between label, field and message: 4 (DESIGN.md CreateAccountForm, field pattern). */
export const fieldStackStyle = { gap: spacing.xs } as const;
