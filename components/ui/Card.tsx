import React from 'react';
import { View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii } from '@/constants/layout';

export interface CardProps extends Omit<ViewProps, 'style'> {
  /** `raised` uses the lighter fill (the promo card, items inside a card). */
  tone?: 'surface' | 'raised';
  style?: StyleProp<ViewStyle>;
}

/** Surface fill, 1 pt hairline, radius 16. Cards are separated by fill and border, never by shadow. */
export function Card({ tone = 'surface', style, ...rest }: CardProps) {
  const { colors } = useTheme();
  return (
    <View
      {...rest}
      style={[
        {
          backgroundColor: tone === 'raised' ? colors.surfaceLight : colors.surface,
          borderColor: colors.border,
          borderWidth: layout.hairline,
          borderRadius: radii.card,
          overflow: 'hidden',
        },
        style,
      ]}
    />
  );
}
