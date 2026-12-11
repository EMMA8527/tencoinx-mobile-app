import React, { useId } from 'react';
import { StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii } from '@/constants/layout';

export interface HeroCardProps extends Omit<ViewProps, 'style'> {
  style?: StyleProp<ViewStyle>;
}

/**
 * The one hero per screen: gold hairline, radius 16 and, in dark mode, a faint gold glow anchored
 * bottom-right behind the chart. Light mode swaps the glow for the app's only shadow.
 */
const styles = StyleSheet.create({
  // Above the glow: positioned siblings paint over in-flow ones on web
  content: { zIndex: 1 },
});

export function HeroCard({ style, children, ...rest }: HeroCardProps) {
  const { colors, mode } = useTheme();
  const glowId = `glow${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const isDark = mode === 'dark';

  return (
    <View
      {...rest}
      style={[
        {
          backgroundColor: colors.surface,
          borderColor: colors.primaryBorder,
          borderWidth: layout.hairline,
          borderRadius: radii.hero,
          overflow: 'hidden',
        },
        isDark
          ? null
          : {
              // 0 8 24 at 6%: the only shadow in the app (DESIGN.md 2.2), tinted with the text colour token
              shadowColor: colors.text,
              shadowOpacity: 0.06,
              shadowRadius: 24,
              shadowOffset: { width: 0, height: 8 },
              elevation: 2,
              overflow: 'visible',
            },
        style,
      ]}
    >
      {isDark ? (
        <View style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}>
          <Svg width="100%" height="100%">
            <Defs>
              <RadialGradient id={glowId} cx="100%" cy="100%" rx="85%" ry="80%" fx="100%" fy="100%">
                <Stop offset="0" stopColor={colors.primary} stopOpacity={0.2} />
                <Stop offset="1" stopColor={colors.primary} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Rect width="100%" height="100%" fill={`url(#${glowId})`} />
          </Svg>
        </View>
      ) : null}
      <View style={styles.content}>{children}</View>
    </View>
  );
}
