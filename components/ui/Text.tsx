import React from 'react';
import { Text as RNText, type StyleProp, type TextProps as RNTextProps, type TextStyle } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import type { ThemeColorKey } from '@/constants/colors';
import { TABULAR_NUMS, maxFontSizeMultiplier, typography, type TextVariant } from '@/constants/typography';

export interface TextProps extends Omit<RNTextProps, 'style'> {
  variant?: TextVariant;
  /** A colour token; defaults to `text`. */
  color?: ThemeColorKey;
  /** Adds tabular numerals to roles that do not have them (quantities, percentages in captions). */
  tabular?: boolean;
  align?: TextStyle['textAlign'];
  style?: StyleProp<TextStyle>;
}

export function Text({
  variant = 'body',
  color = 'text',
  tabular = false,
  align,
  style,
  maxFontSizeMultiplier: maxMultiplier,
  ...rest
}: TextProps) {
  const { colors } = useTheme();
  return (
    <RNText
      maxFontSizeMultiplier={maxMultiplier ?? maxFontSizeMultiplier[variant]}
      {...rest}
      style={[
        typography[variant],
        { color: colors[color] },
        tabular ? { fontVariant: TABULAR_NUMS } : null,
        align ? { textAlign: align } : null,
        style,
      ]}
    />
  );
}
