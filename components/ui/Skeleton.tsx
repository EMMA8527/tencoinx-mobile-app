import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View, type DimensionValue, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@/contexts/ThemeContext';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { radii } from '@/constants/layout';

export interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}

const SHIMMER_MS = 1200;

/** A `surfaceLight` block with a slow shimmer; a static tint when reduce motion is on. Hidden from screen readers. */
export function Skeleton({ width = '100%', height = 16, radius = radii.headerButton, style }: SkeletonProps) {
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();
  const [blockWidth, setBlockWidth] = useState(0);
  const sweep = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion || blockWidth === 0) return undefined;
    sweep.setValue(0);
    const loop = Animated.loop(
      Animated.timing(sweep, { toValue: 1, duration: SHIMMER_MS, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [reduceMotion, blockWidth, sweep]);

  const onLayout = (event: LayoutChangeEvent) => setBlockWidth(event.nativeEvent.layout.width);
  const translateX = sweep.interpolate({ inputRange: [0, 1], outputRange: [-blockWidth, blockWidth] });

  return (
    <View
      onLayout={onLayout}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[{ width, height, borderRadius: radius, backgroundColor: colors.surfaceLight, overflow: 'hidden' }, style]}
    >
      {!reduceMotion && blockWidth > 0 ? (
        <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX }] }]}>
          <LinearGradient
            colors={['transparent', colors.border, 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}
