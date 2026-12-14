import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, StyleSheet, View } from 'react-native';
import { Colors } from '@/constants/colors';
import { layout, radii, spacing } from '@/constants/layout';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { useReduceMotion } from '@/hooks/useReduceMotion';

const logo = require('../assets/images/tcx-logo-transparent.png');

/** Always dark: it continues the native splash (app.json), which is drawn before the chosen theme is known. */
const colors = Colors.dark;
const TRACK = 96;
const FILL = 32;

/**
 * Covers the app until the first route is known. It picks up where the native splash stops, so nothing jumps.
 * `onRetry` is given when the account could not be loaded: the bar is replaced by the reason and a way to try again.
 */
export function LaunchAnimation({ onRetry }: { onRetry?: () => void }) {
  const reduceMotion = useReduceMotion();
  const slide = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion || onRetry) return undefined;
    const loop = Animated.loop(
      Animated.timing(slide, { toValue: 1, duration: 1200, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [onRetry, reduceMotion, slide]);

  const translateX = reduceMotion
    ? (TRACK - FILL) / 2
    : slide.interpolate({ inputRange: [0, 1], outputRange: [-FILL, TRACK] });

  return (
    <View style={styles.container}>
      <Image source={logo} resizeMode="contain" style={styles.logo} accessible={false} />
      {onRetry ? (
        <View style={styles.failed}>
          <Text variant="body" align="center" style={styles.reason} accessibilityLiveRegion="polite">
            We can&apos;t reach TENCOINX. Check your connection and try again.
          </Text>
          <Button label="Try again" onPress={onRetry} testID="launch-retry" />
        </View>
      ) : (
        <View style={styles.track} accessible accessibilityRole="progressbar" accessibilityLabel="Opening TENCOINX">
          <Animated.View style={[styles.fill, { transform: [{ translateX }] }]} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    zIndex: 9999,
  },
  // The size the splash image has on an 852 pt tall phone
  logo: { width: 266, height: 202 },
  // Below the logo without moving it off centre, where the native splash drew it
  track: {
    position: 'absolute',
    top: '50%',
    marginTop: 101 + spacing.xl,
    width: TRACK,
    height: 3,
    borderRadius: radii.full,
    overflow: 'hidden',
    backgroundColor: colors.surfaceLight,
  },
  failed: {
    position: 'absolute',
    top: '50%',
    left: layout.screenPadding,
    right: layout.screenPadding,
    marginTop: 101 + spacing.xl,
    gap: spacing.lg,
  },
  reason: { color: colors.text },
  fill: { width: FILL, height: 3, borderRadius: radii.full, backgroundColor: colors.tint },
});
