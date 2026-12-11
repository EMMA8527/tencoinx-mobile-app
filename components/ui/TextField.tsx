import React, { forwardRef, useState } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  type NativeSyntheticEvent,
  type StyleProp,
  type TextInputFocusEventData,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { Eye, EyeOff, type LucideIcon } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii } from '@/constants/layout';
import { maxFontSizeMultiplier, typography } from '@/constants/typography';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export interface TextFieldProps
  extends Omit<TextInputProps, 'style' | 'placeholderTextColor' | 'secureTextEntry' | 'accessibilityLabel'> {
  /** Sits above the field in `bodyStrong`. A placeholder is an example, never the label. */
  label: string;
  /** Hide the label visually (a search box); it is still the accessibility label. */
  hideLabel?: boolean;
  /** Adds a `danger` asterisk. The asterisk is decoration: screen readers hear "required". */
  required?: boolean;
  /** Adds "(Optional)" in `textSecondary`. */
  optional?: boolean;
  /** An 18 pt icon at the left edge, in `textSecondary`. */
  icon?: LucideIcon;
  /** Something before the icon inside the field, e.g. the country button. It draws its own divider. */
  leading?: React.ReactNode;
  /** A password field: hides the text and adds the Show password / Hide password eye. */
  secure?: boolean;
  /** Helper text under the field in `caption`. An error replaces it. */
  hint?: string;
  /** Names the cause and the fix. Turns the border `danger`. The field keeps what was typed. */
  error?: string;
  /** Centre the value (verification codes). */
  centered?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
}

/**
 * A labelled single-line field: 48 tall, `inputBg`, a 1 pt `borderStrong` edge and radius 12.
 * Focus is a 1.5 pt `tint` edge, an error a `danger` edge with the message below.
 */
export const TextField = forwardRef<TextInput, TextFieldProps>(function TextField(
  {
    label,
    hideLabel = false,
    required = false,
    optional = false,
    icon: Icon,
    leading,
    secure = false,
    hint,
    error,
    centered = false,
    containerStyle,
    onFocus,
    onBlur,
    editable = true,
    testID,
    ...inputProps
  },
  ref,
) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const borderColor = error ? colors.danger : focused ? colors.tint : colors.borderStrong;
  const spoken = `${label}${required ? ', required' : ''}${optional ? ', optional' : ''}`;
  const note = error ?? hint;

  const handleFocus = (event: NativeSyntheticEvent<TextInputFocusEventData>) => {
    setFocused(true);
    onFocus?.(event);
  };
  const handleBlur = (event: NativeSyntheticEvent<TextInputFocusEventData>) => {
    setFocused(false);
    onBlur?.(event);
  };

  return (
    <View style={[styles.field, containerStyle]}>
      {hideLabel ? null : (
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
      )}
      <View
        style={[
          styles.wrap,
          {
            backgroundColor: colors.inputBg,
            borderColor,
            borderWidth: focused || error ? 1.5 : layout.hairline,
            opacity: editable ? 1 : 0.6,
          },
        ]}
      >
        {leading}
        {Icon ? (
          <View style={[styles.lead, leading ? styles.leadAfterLeading : null]}>
            <Icon size={18} color={colors.textSecondary} strokeWidth={1.75} />
          </View>
        ) : null}
        <TextInput
          ref={ref}
          testID={testID}
          accessibilityLabel={spoken}
          accessibilityHint={note}
          aria-invalid={error ? true : undefined}
          aria-required={required || undefined}
          editable={editable}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.tint}
          secureTextEntry={secure && !revealed}
          maxFontSizeMultiplier={maxFontSizeMultiplier.body}
          {...inputProps}
          onFocus={handleFocus}
          onBlur={handleBlur}
          style={[
            styles.input,
            typography.body,
            { color: colors.text, paddingLeft: Icon || leading ? 8 : layout.cardPadding },
            centered ? styles.centered : null,
          ]}
        />
        {secure ? (
          <PressableScale
            accessibilityLabel={revealed ? 'Hide password' : 'Show password'}
            accessibilityState={{ selected: revealed }}
            onPress={() => setRevealed((value) => !value)}
            style={styles.eye}
            haptic={false}
          >
            {revealed ? (
              <EyeOff size={18} color={colors.textSecondary} strokeWidth={1.75} />
            ) : (
              <Eye size={18} color={colors.textSecondary} strokeWidth={1.75} />
            )}
          </PressableScale>
        ) : null}
      </View>
      {note ? (
        <Text
          variant="caption"
          color={error ? 'danger' : 'textSecondary'}
          accessibilityRole={error ? 'alert' : undefined}
          accessibilityLiveRegion={error ? 'polite' : undefined}
        >
          {note}
        </Text>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  field: { gap: 4 },
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: layout.inputHeight,
    borderRadius: radii.input,
    overflow: 'hidden',
  },
  lead: { paddingLeft: layout.cardPadding, justifyContent: 'center' },
  leadAfterLeading: { paddingLeft: 10 },
  input: { flex: 1, height: '100%', paddingRight: layout.cardPadding, outlineStyle: 'none' },
  centered: { textAlign: 'center', letterSpacing: 6 },
  eye: { width: layout.touchTarget, height: '100%', alignItems: 'center', justifyContent: 'center' },
});
