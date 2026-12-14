import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Path } from 'react-native-svg';
import { Text } from '@/components/ui/Text';
import { layout, spacing } from '@/constants/layout';
import { useTheme } from '@/contexts/ThemeContext';

/** The app icon's own corner, which has no layout token (DESIGN.md, CreateAccountScreen: 56 pt, radius 14). */
const ICON = { md: { size: 56, radius: 14 }, lg: { size: 88, radius: 22 } } as const;

/** The app icon with the TENCOINX wordmark under it, the "X" in gold. */
export function Brand({ size = 'md' }: { size?: keyof typeof ICON }) {
  const { colors } = useTheme();
  const icon = ICON[size];
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="TENCOINX" style={styles.brand}>
      <View style={[styles.icon, { width: icon.size, height: icon.size, borderRadius: icon.radius, borderColor: colors.border }]}>
        <Image source={require('@/assets/images/icon.png')} style={styles.art} contentFit="cover" />
      </View>
      <Text variant="title" importantForAccessibility="no" style={styles.wordmark}>
        TENCOIN
        <Text variant="title" color="tint" style={styles.wordmark}>
          X
        </Text>
      </Text>
    </View>
  );
}

/** One soft gold wave for a screen corner. Decoration only: hidden from screen readers and never under a field's touch. */
export function Wave({ corner }: { corner: 'top' | 'bottom' }) {
  const { colors } = useTheme();
  const top = corner === 'top';
  return (
    <View
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[styles.wave, top ? styles.waveTop : styles.waveBottom]}
    >
      {top ? (
        <Svg width={220} height={140} viewBox="0 0 220 140">
          <Path d="M220 0v118c-34-36-78-40-118-30C62 98 30 70 18 0Z" fill={colors.primarySoft} />
          <Path d="M220 34c-30 22-70 30-104 20C86 46 64 26 56 0" fill="none" stroke={colors.primaryBorder} strokeWidth={1} />
        </Svg>
      ) : (
        <Svg width={220} height={120} viewBox="0 0 220 120">
          <Path d="M0 120V36c34 28 76 38 116 30 40-8 74 2 104 54Z" fill={colors.primarySoft} />
          <Path d="M0 78c38 22 80 26 118 18 34-7 62 4 84 24" fill="none" stroke={colors.primaryBorder} strokeWidth={1} />
        </Svg>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { alignItems: 'center', gap: spacing.sm },
  icon: { overflow: 'hidden', borderWidth: layout.hairline },
  // The icon file has a thin black margin outside its rounded square; this crops it
  art: { width: '106%', height: '106%', marginLeft: '-3%', marginTop: '-3%' },
  wordmark: { fontWeight: '800', letterSpacing: 1 },
  wave: { position: 'absolute' },
  waveTop: { top: 0, right: 0 },
  waveBottom: { bottom: 0, left: 0 },
});
