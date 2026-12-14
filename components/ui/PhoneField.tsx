import React, { forwardRef, useCallback, useRef, useState } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { ChevronDown, Phone } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, spacing } from '@/constants/layout';
import { TABULAR_NUMS, maxFontSizeMultiplier } from '@/constants/typography';
import {
  BODY_FONT_SIZE,
  BODY_FONT_WEIGHT,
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

/** One country as the phone field needs it. The screen owns the list and the picker sheet. */
export interface PhoneCountry {
  /** ISO code: "NG". */
  code: string;
  /** "Nigeria". Spoken in the button's name. */
  name: string;
  /** With the plus: "+234". */
  dialCode: string;
  /** The flag glyph from the country data: "🇳🇬". */
  flag: string;
}

export interface PhoneFieldProps
  extends Omit<
    TextInputProps,
    | 'style'
    | 'value'
    | 'onChangeText'
    | 'keyboardType'
    | 'placeholderTextColor'
    | 'selectionColor'
    | 'cursorColor'
    | 'accessibilityLabel'
    | 'accessibilityHint'
  > {
  /** "Phone number". */
  label: string;
  country: PhoneCountry;
  /** Opens the country sheet. */
  onPressCountry: () => void;
  /** The national number as typed, without the dial code. */
  value: string;
  onChangeText: (text: string) => void;
  required?: boolean;
  optional?: boolean;
  helper?: string;
  /** Danger border on the whole field (one border for country and number), message under it, announced. */
  error?: string;
  /** Not editable and the country cannot change: 40%. */
  disabled?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Country button (flag, dial code, chevron), a divider, then the number, all inside one border. The number takes
 * `phone-pad`, `tel` autofill and `telephoneNumber` content type unless the screen overrides them. The ref is the number's TextInput.
 */
export const PhoneField = forwardRef<TextInput, PhoneFieldProps>(function PhoneField(
  {
    label,
    country,
    onPressCountry,
    value,
    onChangeText,
    required,
    optional,
    helper,
    error,
    disabled = false,
    containerStyle,
    onFocus,
    onBlur,
    testID,
    ...rest
  },
  forwardedRef,
) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<TextInput | null>(null);

  const setRefs = useCallback(
    (node: TextInput | null) => {
      inputRef.current = node;
      if (typeof forwardedRef === 'function') forwardedRef(node);
      else if (forwardedRef) forwardedRef.current = node;
    },
    [forwardedRef],
  );
  const targetRef = useFormFieldTarget(Boolean(error), () => inputRef.current?.focus());

  const handleFocus = (event: Parameters<NonNullable<TextInputProps['onFocus']>>[0]) => {
    setFocused(true);
    onFocus?.(event);
  };
  const handleBlur = (event: Parameters<NonNullable<TextInputProps['onBlur']>>[0]) => {
    setFocused(false);
    onBlur?.(event);
  };

  const spokenDial = country.dialCode.replace(/^\+/, 'plus ');

  return (
    <View ref={targetRef} style={[fieldStackStyle, containerStyle]}>
      <FieldLabel label={label} required={required} optional={optional} />
      <FieldFrame focused={focused} error={Boolean(error)} disabled={disabled} style={styles.frame}>
        <PressableScale
          testID={testID ? `${testID}-country` : undefined}
          accessibilityLabel={`Country code, ${country.name}, ${spokenDial}. Change country`}
          disabled={disabled}
          onPress={onPressCountry}
          style={styles.country}
          contentStyle={styles.countryContent}
        >
          <Text variant="body" importantForAccessibility="no">
            {country.flag}
          </Text>
          <Text variant="bodyStrong" tabular>
            {country.dialCode}
          </Text>
          <ChevronDown size={FIELD_ICON_SIZE - 2} color={colors.textSecondary} strokeWidth={1.75} />
        </PressableScale>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <View style={styles.phoneIcon}>
          <Phone size={FIELD_ICON_SIZE} color={colors.textSecondary} strokeWidth={1.75} />
        </View>
        <TextInput
          ref={setRefs}
          testID={testID}
          value={value}
          onChangeText={onChangeText}
          onFocus={handleFocus}
          onBlur={handleBlur}
          editable={!disabled}
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.tint}
          cursorColor={colors.tint}
          maxFontSizeMultiplier={maxFontSizeMultiplier.body}
          accessibilityLabel={`${spokenFieldLabel(label, required, optional)}, ${country.name}`}
          accessibilityHint={error ?? helper}
          {...rest}
          style={[styles.input, { color: colors.text, fontVariant: TABULAR_NUMS }]}
        />
      </FieldFrame>
      <FieldMessage error={error} helper={helper} />
    </View>
  );
});

const styles = StyleSheet.create({
  // The country button carries its own padding so its 44 pt target starts at the field edge
  frame: { paddingHorizontal: 0 },
  country: { alignSelf: 'stretch', justifyContent: 'center' },
  countryContent: {
    minHeight: layout.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingLeft: spacing.md,
    paddingRight: spacing.sm,
  },
  divider: { width: layout.hairline, alignSelf: 'stretch' },
  phoneIcon: { marginLeft: spacing.md },
  input: {
    flex: 1,
    minHeight: layout.inputHeight - layout.hairline * 2,
    paddingVertical: 0,
    paddingLeft: FIELD_ICON_GAP - 2,
    paddingRight: spacing.md,
    fontSize: BODY_FONT_SIZE,
    fontWeight: BODY_FONT_WEIGHT,
    textAlignVertical: 'center',
    // The frame is the focus ring; browsers would draw a second one
    outlineStyle: 'solid',
    outlineWidth: 0,
  },
});
