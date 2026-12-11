import React, { useCallback, useRef } from 'react';
import {
  Animated,
  Pressable,
  type AccessibilityRole,
  type AccessibilityState,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { press } from '@/constants/layout';
import { useReduceMotion } from '@/hooks/useReduceMotion';

export interface PressableScaleProps
  extends Omit<PressableProps, 'style' | 'children' | 'accessibilityLabel' | 'accessibilityRole'> {
  /** Required: every touchable says what it does. */
  accessibilityLabel: string;
  accessibilityRole?: AccessibilityRole;
  /** Layout of the touchable itself (flex, width, margins). */
  style?: StyleProp<ViewStyle>;
  /** Appearance of the content that scales (fill, border, radius, padding). */
  contentStyle?: StyleProp<ViewStyle>;
  /** Light haptic on press-in. On by default. */
  haptic?: boolean;
  children?: React.ReactNode;
}

/**
 * The one touchable every ui primitive is built on: press scale 0.97 with a light haptic.
 * With reduce motion on, the scale is skipped and the haptic stays.
 */
export function PressableScale({
  accessibilityRole = 'button',
  accessibilityState,
  disabled,
  haptic = true,
  onPressIn,
  onPressOut,
  style,
  contentStyle,
  children,
  ...rest
}: PressableScaleProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const reduceMotion = useReduceMotion();

  const animateTo = useCallback(
    (toValue: number) => {
      if (reduceMotion) return;
      Animated.timing(scale, { toValue, duration: press.scaleMs, useNativeDriver: true }).start();
    },
    [reduceMotion, scale],
  );

  const handlePressIn = useCallback(
    (event: GestureResponderEvent) => {
      animateTo(press.scale);
      if (haptic && !disabled) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onPressIn?.(event);
    },
    [animateTo, disabled, haptic, onPressIn],
  );

  const handlePressOut = useCallback(
    (event: GestureResponderEvent) => {
      animateTo(1);
      onPressOut?.(event);
    },
    [animateTo, onPressOut],
  );

  const state: AccessibilityState = { ...accessibilityState, disabled: Boolean(disabled) || accessibilityState?.disabled };

  return (
    <Pressable
      accessibilityRole={accessibilityRole}
      accessibilityState={state}
      disabled={disabled}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={style}
      {...rest}
    >
      <Animated.View style={[{ transform: [{ scale }] }, contentStyle]}>{children}</Animated.View>
    </Pressable>
  );
}
