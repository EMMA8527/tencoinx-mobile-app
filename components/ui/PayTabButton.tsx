import React, { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { QrCode } from 'lucide-react-native';
import type { BottomTabBarButtonProps } from '@react-navigation/bottom-tabs';
import { useTheme } from '@/contexts/ThemeContext';
import { layout } from '@/constants/layout';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

const SIZE = layout.payButton;
/** `background` ring around the disc, so it reads as cut out of the bar. */
const RING = 4;

/**
 * The raised centre tab: a 64 pt gold circle (radial gold gradient), a QR icon and a PAY label in
 * `onPrimary` (the AA override: white on gold is 2.0:1), a 4 pt `background` ring, lifted 20 pt above the bar, with a soft glow in dark mode.
 */
export function PayTabButton({ onPress, onLongPress, accessibilityState, testID }: BottomTabBarButtonProps) {
  const { colors, mode } = useTheme();
  const gradientId = `pay${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <View style={styles.slot} pointerEvents="box-none">
      <PressableScale
        testID={testID}
        accessibilityLabel="Pay"
        accessibilityRole="tab"
        accessibilityState={accessibilityState}
        onPress={onPress}
        onLongPress={onLongPress}
        style={styles.raise}
        contentStyle={[
          styles.ring,
          { backgroundColor: colors.background },
          mode === 'dark'
            ? { shadowColor: colors.primary, shadowOpacity: 0.45, shadowRadius: 18, shadowOffset: { width: 0, height: 4 }, elevation: 8 }
            : null,
        ]}
      >
        <View style={styles.disc}>
        <Svg width={SIZE} height={SIZE} style={StyleSheet.absoluteFill}>
          <Defs>
            <RadialGradient id={gradientId} cx="50%" cy="35%" rx="70%" ry="70%" fx="50%" fy="35%">
              <Stop offset="0" stopColor={colors.primaryLight} />
              <Stop offset="1" stopColor={colors.primary} />
            </RadialGradient>
          </Defs>
          <Circle cx={SIZE / 2} cy={SIZE / 2} r={SIZE / 2} fill={`url(#${gradientId})`} />
        </Svg>
        <View style={styles.face}>
          <QrCode size={26} color={colors.onPrimary} strokeWidth={1.75} />
          <Text variant="tab" color="onPrimary">
            PAY
          </Text>
        </View>
        </View>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { flex: 1, alignItems: 'center' },
  raise: { marginTop: -(layout.payButtonRaise + RING) },
  ring: {
    width: SIZE + RING * 2,
    height: SIZE + RING * 2,
    borderRadius: (SIZE + RING * 2) / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disc: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, alignItems: 'center', justifyContent: 'center' },
  // Above the absolutely positioned gradient (positioned siblings paint over in-flow ones on web)
  face: { alignItems: 'center', gap: 1, zIndex: 1 },
});
