import React, { forwardRef, useCallback, useRef, useState } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii, spacing } from '@/constants/layout';
import { TABULAR_NUMS, maxFontSizeMultiplier, typography } from '@/constants/typography';
import { editAmountText, formatAmountDisplay } from './amountText';
import { FieldMessage, useAnnounceError } from './FieldShell';
import { useFormFieldTarget } from './formFocus';
import { GoldWash } from './GoldWash';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export interface AmountFieldProps {
  /** A plain decimal string: "1500.5", "" when empty. Never a number. A trailing "." is legal while typing (use `finalizeAmount`). */
  value: string;
  /** Receives the new decimal string. The field groups thousands for display only; this value has no commas. */
  onChangeValue: (value: string) => void;
  /** Decimals kept: 2 for fiat, the coin's precision for crypto, 0 for whole units. Extra digits are not accepted. */
  maxDecimals: number;
  /** Integer digits kept. Defaults to 15. */
  maxIntegerDigits?: number;
  /** Shown before the figure: "₦", "$", or a ticker for crypto ("BTC"). */
  currencySymbol: string;
  /** Names the control for screen readers: "Amount to send, in naira". */
  label: string;
  /** Shown while empty. Default "0". */
  placeholder?: string;
  /** Above the figure: the currency switcher pill, if more than one currency is allowed. */
  header?: React.ReactNode;
  /** Line under the figure, `textSecondary`: "Balance ₦46,440.00". */
  balance?: string;
  /** Shows the gold Max chip beside the balance. The screen sets the value (the server's maximum), so rules stay on the server. */
  onMax?: () => void;
  /** Spoken name of the Max chip. Default "Use the maximum amount". */
  maxAccessibilityLabel?: string;
  /** Limits and fees, in `caption` `textMuted`: "Daily limit ₦500,000 · ₦4,500 left today". Replaced by `error`. */
  detail?: string;
  /** The server's message, shown under the figure in `danger`, announced; the figure turns `danger` too. */
  error?: string;
  /** Read-only while a request runs. */
  disabled?: boolean;
  autoFocus?: boolean;
  onBlur?: () => void;
  onSubmitEditing?: () => void;
  returnKeyType?: 'done' | 'next' | 'go';
  containerStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

const DISPLAY_FONT_SIZE = typography.display.fontSize ?? 26;
const DISPLAY_LINE_HEIGHT = typography.display.lineHeight ?? 32;

/** Upper bounds for bold tabular digits and for "," and "." on iOS, Android and web: too wide is safe, too narrow clips. */
const DIGIT_EM = 0.66;
const MARK_EM = 0.32;
/** The figure shrinks to at most 60% (about 16 pt) before it would clip; the integer-digit cap keeps it inside that. */
const MIN_SCALE = 0.6;
/** Room for the caret and sub-pixel rounding. */
const CARET_ROOM = 4;

function figureWidthEm(text: string): number {
  let em = 0;
  for (let i = 0; i < text.length; i += 1) em += text[i] === ',' || text[i] === '.' ? MARK_EM : DIGIT_EM;
  return em;
}

/**
 * The amount being sent, bought or withdrawn: `display` type, centred, tabular, grouped thousands while typing, shrinking
 * rather than wrapping. Value in and out is a decimal STRING; all parsing is string work (see amountText.ts).
 * Below it: an optional balance with a Max chip, then the limits, or the error instead. The ref is the TextInput.
 */
export const AmountField = forwardRef<TextInput, AmountFieldProps>(function AmountField(
  {
    value,
    onChangeValue,
    maxDecimals,
    maxIntegerDigits,
    currencySymbol,
    label,
    placeholder = '0',
    header,
    balance,
    onMax,
    maxAccessibilityLabel = 'Use the maximum amount',
    detail,
    error,
    disabled = false,
    autoFocus,
    onBlur,
    onSubmitEditing,
    returnKeyType,
    containerStyle,
    testID,
  },
  forwardedRef,
) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const [available, setAvailable] = useState(0);
  const inputRef = useRef<TextInput | null>(null);
  const targetRef = useFormFieldTarget(Boolean(error), () => inputRef.current?.focus());
  useAnnounceError(error);

  const setRefs = useCallback(
    (node: TextInput | null) => {
      inputRef.current = node;
      if (typeof forwardedRef === 'function') forwardedRef(node);
      else if (forwardedRef) forwardedRef.current = node;
    },
    [forwardedRef],
  );

  const display = formatAmountDisplay(value);
  const onLayout = (event: LayoutChangeEvent) => setAvailable(event.nativeEvent.layout.width);

  // Largest scale at which symbol + figure fit the row; text scaling is allowed up to the display ceiling
  const base = DISPLAY_FONT_SIZE;
  const textScale = Math.min(fontScale, maxFontSizeMultiplier.display);
  // "₦5,000" but "BTC 0.0012": a ticker needs a space before the figure
  const symbol = /^[A-Za-z]{2,}$/.test(currencySymbol) ? `${currencySymbol} ` : currencySymbol;
  const symbolEm = figureWidthEm(symbol) + MARK_EM;
  const shownEm = figureWidthEm(display === '' ? placeholder : display) + symbolEm;
  const fits = available > 0 ? available / (shownEm * base * textScale + CARET_ROOM) : 1;
  const scale = Math.max(MIN_SCALE, Math.min(1, fits));
  const fontSize = base * scale;
  const lineHeight = DISPLAY_LINE_HEIGHT * scale;
  const inputWidth = Math.ceil(figureWidthEm(display === '' ? placeholder : display) * fontSize * textScale) + CARET_ROOM;
  const figureColor = error ? colors.danger : colors.text;

  const format = { maxDecimals, maxIntegerDigits };

  return (
    <View ref={targetRef} style={[styles.root, containerStyle]}>
      {header ? <View style={styles.header}>{header}</View> : null}
      <View style={styles.row} onLayout={onLayout}>
        <Text
          variant="display"
          tabular
          importantForAccessibility="no"
          accessibilityElementsHidden
          style={{ fontSize, lineHeight, color: figureColor }}
          maxFontSizeMultiplier={maxFontSizeMultiplier.display}
        >
          {symbol}
        </Text>
        <TextInput
          ref={setRefs}
          testID={testID}
          value={display}
          onChangeText={(raw) => onChangeValue(editAmountText(value, raw, format))}
          onBlur={onBlur}
          onSubmitEditing={onSubmitEditing}
          returnKeyType={returnKeyType}
          autoFocus={autoFocus}
          editable={!disabled}
          keyboardType={maxDecimals > 0 ? 'decimal-pad' : 'number-pad'}
          inputMode={maxDecimals > 0 ? 'decimal' : 'numeric'}
          autoCorrect={false}
          spellCheck={false}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.tint}
          cursorColor={colors.tint}
          maxFontSizeMultiplier={maxFontSizeMultiplier.display}
          accessibilityLabel={label}
          accessibilityHint={error ?? detail}
          style={[
            styles.input,
            {
              width: inputWidth,
              fontSize,
              lineHeight,
              color: figureColor,
              fontWeight: typography.display.fontWeight,
              letterSpacing: typography.display.letterSpacing,
              fontVariant: TABULAR_NUMS,
            },
          ]}
        />
      </View>
      {balance || onMax ? (
        <View style={styles.meta}>
          {balance ? (
            <Text variant="caption" color="textSecondary" tabular>
              {balance}
            </Text>
          ) : null}
          {onMax ? (
            <PressableScale
              accessibilityLabel={maxAccessibilityLabel}
              disabled={disabled}
              onPress={onMax}
              // 32 drawn, 6 above and below reach the 44 target
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              contentStyle={[styles.max, { backgroundColor: colors.surface, borderColor: colors.primaryBorder }]}
            >
              <GoldWash />
              <Text variant="bodyStrong" color="primaryLight">
                Max
              </Text>
            </PressableScale>
          ) : null}
        </View>
      ) : null}
      {error || detail ? <FieldMessage error={error} helper={detail} align="center" /> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  root: { alignItems: 'center', gap: spacing.sm },
  header: { alignItems: 'center' },
  row: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  // The caret shows focus; browsers would draw a ring around the figure
  input: { padding: 0, margin: 0, textAlign: 'left', outlineStyle: 'solid', outlineWidth: 0 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  max: {
    height: layout.chipHeight,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.full,
    borderWidth: layout.hairline,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
