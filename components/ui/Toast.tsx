import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';
import { CircleAlert, CircleCheck, Info, type LucideIcon } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/contexts/ThemeContext';
import type { ThemeColorKey } from '@/constants/colors';
import { layout, radii, spacing } from '@/constants/layout';
import { useIsCovered } from '@/hooks/useAppLock';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { Text } from './Text';

export type ToastTone = 'success' | 'info' | 'error';

export interface ToastOptions {
  /** Default `info`. */
  tone?: ToastTone;
  /** Makes the whole toast tappable, e.g. "Undo". Say so in the message. */
  onPress?: () => void;
}

interface ToastEntry extends ToastOptions {
  id: number;
  message: string;
}

const VISIBLE_MS = 4000;
const MOVE_MS = 200;
const MAX_WIDTH = 560;

type Listener = (entry: ToastEntry) => void;
/** Mounted hosts, the newest last: it alone shows the toast. */
const hosts: Listener[] = [];
let nextId = 1;

const TONES: Record<ToastTone, { icon: LucideIcon; color: ThemeColorKey; haptic: Haptics.NotificationFeedbackType }> = {
  success: { icon: CircleCheck, color: 'success', haptic: Haptics.NotificationFeedbackType.Success },
  info: { icon: Info, color: 'tint', haptic: Haptics.NotificationFeedbackType.Warning },
  error: { icon: CircleAlert, color: 'danger', haptic: Haptics.NotificationFeedbackType.Error },
};

/**
 * One short line that confirms an action or explains a blocked one. Screens call it through `useToast()`.
 * A new toast replaces the one showing. It sits under any open sheet, so close the sheet first. While the app is locked
 * or in the app switcher it is neither shown nor read out: it waits.
 */
export function showToast(message: string, options: ToastOptions = {}): void {
  void Haptics.notificationAsync(TONES[options.tone ?? 'info'].haptic);
  hosts[hosts.length - 1]?.({ ...options, id: nextId++, message });
}

/** Mounted once, in app/_layout.tsx, inside SafeAreaProvider and after the navigator. */
export function ToastHost() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const covered = useIsCovered();
  const [entry, setEntry] = useState<ToastEntry | null>(null);
  const presence = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    hosts.push(setEntry);
    return () => {
      hosts.splice(hosts.indexOf(setEntry), 1);
    };
  }, []);

  const hold = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);

  const hide = useCallback(() => {
    hold();
    Animated.timing(presence, { toValue: 0, duration: MOVE_MS, useNativeDriver: true }).start(({ finished }) => {
      if (finished) setEntry(null);
    });
  }, [hold, presence]);

  const hideLater = useCallback(() => {
    hold();
    timer.current = setTimeout(hide, VISIBLE_MS);
  }, [hide, hold]);

  useEffect(() => {
    if (!entry || covered) return undefined;
    // Android and web announce the live region below
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(entry.message);
    Animated.timing(presence, {
      toValue: 1,
      duration: MOVE_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
    hideLater();
    return hold;
  }, [covered, entry, hideLater, hold, presence]);

  const tone = TONES[entry?.tone ?? 'info'];
  const Icon = tone.icon;
  const translateY = reduceMotion ? 0 : presence.interpolate({ inputRange: [0, 1], outputRange: [-spacing.xxl, 0] });

  return (
    // Always mounted: a live region announces text added to it, not its own arrival
    <View role="status" accessibilityLiveRegion="polite" style={[styles.host, { top: insets.top + spacing.sm }]}>
      {entry && !covered ? (
        <Animated.View style={[styles.move, { opacity: presence, transform: [{ translateY }] }]}>
          <Pressable
            accessibilityRole={entry.onPress ? 'button' : 'text'}
            accessibilityLabel={entry.message}
            accessibilityHint={entry.onPress ? undefined : 'Tap to dismiss'}
            onPressIn={hold}
            onPressOut={hideLater}
            onPress={() => {
              hide();
              entry.onPress?.();
            }}
            style={[styles.toast, { backgroundColor: colors.surfaceLight, borderColor: colors.border }]}
            testID="toast"
          >
            <Icon size={18} color={colors[tone.color]} strokeWidth={1.75} />
            <Text style={styles.message} numberOfLines={2}>
              {entry.message}
            </Text>
          </Pressable>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: layout.screenPadding,
    right: layout.screenPadding,
    alignItems: 'center',
    zIndex: 1,
    pointerEvents: 'box-none',
  },
  move: { width: '100%', maxWidth: MAX_WIDTH },
  toast: {
    minHeight: layout.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.tile,
    borderWidth: layout.hairline,
  },
  message: { flex: 1 },
});
