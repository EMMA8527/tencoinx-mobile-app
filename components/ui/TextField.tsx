import React, { forwardRef, useCallback, useRef, useState } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { Eye, EyeOff, Lock, X, type LucideIcon } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, spacing } from '@/constants/layout';
import { TABULAR_NUMS, maxFontSizeMultiplier } from '@/constants/typography';
import {
  FIELD_ICON_GAP,
  BODY_FONT_SIZE,
  BODY_FONT_WEIGHT,
  BODY_LINE_HEIGHT,
  FIELD_ICON_SIZE,
  FIELD_VERTICAL_PADDING,
  FieldFrame,
  FieldLabel,
  FieldMessage,
  fieldStackStyle,
  spokenFieldLabel,
} from './FieldShell';
import { useFormFieldTarget } from './formFocus';
import { IconButton } from './IconButton';
import { Text } from './Text';

type OwnedTextInputProps =
  | 'style'
  | 'value'
  | 'onChangeText'
  | 'secureTextEntry'
  | 'placeholderTextColor'
  | 'selectionColor'
  | 'cursorColor'
  | 'accessibilityLabel'
  | 'accessibilityHint'
  | 'editable';

export interface TextFieldProps extends Omit<TextInputProps, OwnedTextInputProps> {
  /** Always visible above the field; a placeholder never stands in for it. Sentence case: "Full name". */
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  /** Adds a `danger` asterisk, and "required" to the spoken name. */
  required?: boolean;
  /** Adds "(Optional)" after the label. */
  optional?: boolean;
  /** An 18 pt lucide icon at the left edge. */
  icon?: LucideIcon;
  /** Text before the value: "$", "₦". Decorative; put the currency in the label for screen readers. */
  prefix?: string;
  /** Anything at the right edge (a unit, a paste button). Keep it at least 44 wide and tall when it is touchable. */
  trailing?: React.ReactNode;
  /** Shows a 44 pt clear button while there is text. It empties the field and puts focus back in it. */
  clearable?: boolean;
  /** Password entry with an eye toggle ("Show password" / "Hide password"). Turns autocorrect and capitals off. */
  secure?: boolean;
  /** Why it cannot be edited ("This is the name on your verified ID."). Pair with `readOnly`; shown under the field with a lock. */
  readOnlyReason?: string;
  /** Neutral hint under the field, replaced by `error` while there is one. */
  helper?: string;
  /** Names the cause and the fix. Danger border, message under the field, announced, and the form scrolls to it. */
  error?: string;
  /** Layout of the whole field (margins, flex). */
  containerStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

const NUMERIC_KEYBOARDS: readonly TextInputProps['keyboardType'][] = [
  'numeric',
  'number-pad',
  'decimal-pad',
  'phone-pad',
];

/**
 * A labelled single-line field (multiline with `multiline`): 48 tall, `inputBg`, 1 pt `borderStrong` edge, radius 12,
 * a 1.5 pt `tint` ring on focus and `danger` on error. It keeps what was typed after an error. All other TextInput
 * props pass through (`keyboardType`, `autoComplete`, `textContentType`, `returnKeyType`, `onSubmitEditing`, `maxLength`).
 * The ref is the TextInput.
 */
export const TextField = forwardRef<TextInput, TextFieldProps>(function TextField(
  {
    label,
    value,
    onChangeText,
    required,
    optional,
    icon: Icon,
    prefix,
    trailing,
    clearable = false,
    secure = false,
    readOnly = false,
    readOnlyReason,
    helper,
    error,
    containerStyle,
    onFocus,
    onBlur,
    multiline = false,
    numberOfLines = 3,
    keyboardType,
    testID,
    ...rest
  },
  forwardedRef,
) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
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

  const showClear = clearable && value.length > 0 && !readOnly;
  const isNumeric = keyboardType !== undefined && NUMERIC_KEYBOARDS.includes(keyboardType);
  const inputHeight = multiline
    ? BODY_LINE_HEIGHT * numberOfLines + FIELD_VERTICAL_PADDING * 2
    : layout.inputHeight - layout.hairline * 2;
  const note = readOnly ? (readOnlyReason ?? helper) : helper;

  return (
    <View ref={targetRef} style={[fieldStackStyle, containerStyle]}>
      <FieldLabel label={label} required={required} optional={optional} />
      <FieldFrame
        focused={focused}
        error={Boolean(error)}
        readOnly={readOnly}
        minHeight={multiline ? inputHeight + layout.hairline * 2 : layout.inputHeight}
        alignTop={multiline}
      >
        {Icon ? (
          <View style={[styles.icon, multiline ? styles.iconTop : null]}>
            <Icon size={FIELD_ICON_SIZE} color={colors.textSecondary} strokeWidth={1.75} />
          </View>
        ) : null}
        {prefix ? (
          <Text
            variant="bodyStrong"
            color="textSecondary"
            tabular
            style={[styles.prefix, multiline ? styles.iconTop : null]}
            importantForAccessibility="no"
          >
            {prefix}
          </Text>
        ) : null}
        <TextInput
          ref={setRefs}
          testID={testID}
          value={value}
          onChangeText={onChangeText}
          onFocus={handleFocus}
          onBlur={handleBlur}
          multiline={multiline}
          numberOfLines={multiline ? numberOfLines : 1}
          keyboardType={keyboardType}
          secureTextEntry={secure && !revealed}
          autoCapitalize={secure ? 'none' : undefined}
          autoCorrect={secure ? false : undefined}
          spellCheck={secure ? false : undefined}
          editable={!readOnly}
          readOnly={readOnly}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.tint}
          cursorColor={colors.tint}
          maxFontSizeMultiplier={maxFontSizeMultiplier.body}
          accessibilityLabel={spokenFieldLabel(label, required, optional)}
          accessibilityHint={error ?? note}
          {...rest}
          style={[
            styles.input,
            {
              color: readOnly ? colors.textSecondary : colors.text,
              minHeight: inputHeight,
              fontVariant: isNumeric ? TABULAR_NUMS : undefined,
            },
            multiline ? styles.multiline : null,
          ]}
        />
        {showClear ? (
          <IconButton
            icon={X}
            variant="plain"
            color="textSecondary"
            accessibilityLabel={`Clear ${label.toLowerCase()}`}
            onPress={() => {
              onChangeText('');
              inputRef.current?.focus();
            }}
            style={styles.action}
          />
        ) : null}
        {secure ? (
          <IconButton
            icon={revealed ? Eye : EyeOff}
            variant="plain"
            color="textSecondary"
            accessibilityLabel={revealed ? 'Hide password' : 'Show password'}
            onPress={() => setRevealed((shown) => !shown)}
            style={styles.action}
          />
        ) : null}
        {trailing}
        {readOnly ? (
          <View style={styles.lock} accessible={false} importantForAccessibility="no-hide-descendants">
            <Lock size={FIELD_ICON_SIZE} color={colors.textMuted} strokeWidth={1.75} />
          </View>
        ) : null}
      </FieldFrame>
      <FieldMessage error={error} helper={note} />
    </View>
  );
});

const styles = StyleSheet.create({
  icon: { marginRight: FIELD_ICON_GAP, justifyContent: 'center', alignSelf: 'center' },
  iconTop: { alignSelf: 'flex-start', marginTop: FIELD_VERTICAL_PADDING },
  prefix: { marginRight: spacing.xs, alignSelf: 'center' },
  input: {
    flex: 1,
    paddingVertical: 0,
    paddingHorizontal: 0,
    fontSize: BODY_FONT_SIZE,
    fontWeight: BODY_FONT_WEIGHT,
    textAlignVertical: 'center',
    // The frame is the focus ring; browsers would draw a second one
    outlineStyle: 'solid',
    outlineWidth: 0,
  },
  multiline: {
    paddingVertical: FIELD_VERTICAL_PADDING,
    lineHeight: BODY_LINE_HEIGHT,
    textAlignVertical: 'top',
  },
  // The buttons are 44 wide; pull them over the field padding so the icon, not the target, sits at the edge
  action: { marginRight: -spacing.sm, marginVertical: -spacing.xs },
  lock: { marginLeft: FIELD_ICON_GAP, justifyContent: 'center', alignSelf: 'center' },
});
