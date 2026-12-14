import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Clock, X } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/contexts/ThemeContext';
import type { ThemeColorKey } from '@/constants/colors';
import { layout, radii, spacing } from '@/constants/layout';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { Button } from './Button';
import { Text } from './Text';

/** `pending`: sent but not finished, or the answer never came. Never show an unknown outcome as `failed`. */
export type ResultStatus = 'success' | 'pending' | 'failed';

export interface ResultAction {
  label: string;
  onPress: () => void;
  loading?: boolean;
}

export interface ResultStateProps {
  status: ResultStatus;
  /** Echoes the verb of the button: "Sent", "Withdrawal is processing", "Transfer not sent". */
  title: string;
  /** One sentence on what happens next, and when. */
  body?: string;
  /** Already formatted, with its currency. */
  amount?: string;
  /** Detail rows (reference, recipient, fee), in a card of your own. */
  children?: React.ReactNode;
  primary: ResultAction;
  secondary?: ResultAction;
  testID?: string;
}

const TONES: Record<ResultStatus, { mark: ThemeColorKey; fill: ThemeColorKey }> = {
  success: { mark: 'success', fill: 'successSoft' },
  pending: { mark: 'warning', fill: 'primarySoft' },
  failed: { mark: 'danger', fill: 'dangerSoft' },
};

const RING = 72;
const MARK = 36;

/** The full-screen outcome of a money action. The actions are pinned at the bottom. */
export function ResultState({ status, title, body, amount, children, primary, secondary, testID }: ResultStateProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const tone = TONES[status];

  // Also runs when a pending result settles while the person is looking at it
  useEffect(() => {
    if (status === 'success') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (status === 'failed') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(title);
  }, [status, title]);

  return (
    <View testID={testID} style={[styles.root, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
        {/* Tinted fills sit on `surface`, never straight on `background` (DESIGN.md 3.1) */}
        <View
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          style={[styles.ring, { backgroundColor: colors.surface, borderColor: colors[tone.mark] }]}
        >
          <View style={[StyleSheet.absoluteFill, { backgroundColor: colors[tone.fill] }]} />
          {status === 'success' ? <DrawnCheck color={colors[tone.mark]} /> : null}
          {status === 'pending' ? <Clock size={MARK} color={colors[tone.mark]} strokeWidth={1.75} /> : null}
          {status === 'failed' ? <X size={MARK} color={colors[tone.mark]} strokeWidth={1.75} /> : null}
        </View>
        <View accessibilityLiveRegion="polite" style={styles.copy}>
          <Text variant="title" align="center" accessibilityRole="header">
            {title}
          </Text>
          {amount ? (
            <Text variant="display" align="center" numberOfLines={1} adjustsFontSizeToFit>
              {amount}
            </Text>
          ) : null}
          {body ? (
            <Text color="textSecondary" align="center">
              {body}
            </Text>
          ) : null}
        </View>
        {children ? <View style={styles.details}>{children}</View> : null}
      </ScrollView>
      <View style={[styles.actions, { paddingBottom: insets.bottom + spacing.lg }]}>
        <Button
          label={primary.label}
          onPress={primary.onPress}
          loading={primary.loading}
          testID={testID ? `${testID}-primary` : undefined}
        />
        {secondary ? (
          <Button
            label={secondary.label}
            variant="secondary"
            onPress={secondary.onPress}
            loading={secondary.loading}
            testID={testID ? `${testID}-secondary` : undefined}
          />
        ) : null}
      </View>
    </View>
  );
}

const CHECK_PATH = 'M4 12l5 5L20 6';
/** The path's length in its 24-unit box: 5√2 + 11√2, rounded up. */
const CHECK_LENGTH = 23;
const DRAW_MS = 400;

/** The check draws itself once, left to right; already drawn with reduce motion. */
function DrawnCheck({ color }: { color: string }) {
  const reduceMotion = useReduceMotion();
  const progress = useRef(new Animated.Value(0)).current;
  const [drawn, setDrawn] = useState(0);

  useEffect(() => {
    if (reduceMotion) {
      setDrawn(1);
      return undefined;
    }
    const id = progress.addListener(({ value }) => setDrawn(value));
    const draw = Animated.timing(progress, {
      toValue: 1,
      duration: DRAW_MS,
      delay: 120,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    draw.start();
    return () => {
      draw.stop();
      progress.removeListener(id);
    };
  }, [progress, reduceMotion]);

  return (
    <Svg width={MARK} height={MARK} viewBox="0 0 24 24">
      <Path
        d={CHECK_PATH}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={[CHECK_LENGTH, CHECK_LENGTH]}
        strokeDashoffset={CHECK_LENGTH * (1 - drawn)}
        // A round cap would show as a dot before the line starts
        strokeOpacity={drawn > 0 ? 1 : 0}
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xl,
    paddingHorizontal: layout.screenPadding,
    paddingVertical: spacing.xxl,
  },
  ring: {
    width: RING,
    height: RING,
    borderRadius: radii.full,
    borderWidth: 1.5,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: { alignItems: 'center', gap: spacing.sm },
  details: { alignSelf: 'stretch' },
  actions: { paddingHorizontal: layout.screenPadding, paddingTop: spacing.md, gap: spacing.sm },
});
