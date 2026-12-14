import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { radii } from '@/constants/layout';
import { useReduceMotion } from '@/hooks/useReduceMotion';

const SWITCH_TRACK_WIDTH = 44;
const SWITCH_TRACK_HEIGHT = 26;
const SWITCH_THUMB = 19;
const SWITCH_TRAVEL = 18;

/** The switch drawn inside a row: 44 x 26, `tint` when on. The row is the touch target, so this has no handler. */
export function SwitchMark({ on, disabled = false }: { on: boolean; disabled?: boolean }) {
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();
  const travel = useRef(new Animated.Value(on ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion) {
      travel.setValue(on ? 1 : 0);
      return;
    }
    Animated.timing(travel, { toValue: on ? 1 : 0, duration: 120, useNativeDriver: true }).start();
  }, [on, reduceMotion, travel]);

  const translateX = travel.interpolate({ inputRange: [0, 1], outputRange: [0, SWITCH_TRAVEL] });

  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[
        styles.track,
        { backgroundColor: on ? colors.tint : colors.surfaceLight, borderColor: on ? colors.tint : colors.borderStrong },
        disabled ? styles.dim : null,
      ]}
    >
      <Animated.View
        style={[styles.thumb, { backgroundColor: on ? colors.onPrimary : colors.textSecondary, transform: [{ translateX }] }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  dim: { opacity: 0.4 },
  track: {
    width: SWITCH_TRACK_WIDTH,
    height: SWITCH_TRACK_HEIGHT,
    borderRadius: radii.full,
    borderWidth: 1.5,
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  thumb: { width: SWITCH_THUMB, height: SWITCH_THUMB, borderRadius: radii.full },
});
