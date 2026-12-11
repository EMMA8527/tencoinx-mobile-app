import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/contexts/ThemeContext';

const WIDTH = 220;

/**
 * Two soft gold waves in the top-right and bottom-left corners: the brand's version of the reference's orange swoosh.
 * A `primarySoft` fill with a 1 pt `primaryBorder` line. Decoration only: hidden from screen readers, never takes a
 * touch, and drawn before the content so it sits under every field. Absolutely positioned: place it first inside a
 * `position: 'relative'` parent.
 */
export function AuthWaves({ topOffset = 0 }: { topOffset?: number }) {
  const { colors } = useTheme();
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}
    >
      <Svg width={WIDTH} height={140} viewBox="0 0 220 140" style={[styles.top, { top: topOffset - 36 }]}>
        <Path d="M220 0v118c-34-36-78-40-118-30C62 98 30 70 18 0Z" fill={colors.primarySoft} />
        <Path d="M220 34c-30 22-70 30-104 20C86 46 64 26 56 0" fill="none" stroke={colors.primaryBorder} strokeWidth={1} />
      </Svg>
      <Svg width={WIDTH} height={120} viewBox="0 0 220 120" style={styles.bottom}>
        <Path d="M0 120V36c34 28 76 38 116 30 40-8 74 2 104 54Z" fill={colors.primarySoft} />
        <Path d="M0 78c38 22 80 26 118 18 34-7 62 4 84 24" fill="none" stroke={colors.primaryBorder} strokeWidth={1} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', right: 0 },
  bottom: { position: 'absolute', left: 0, bottom: -28 },
});
