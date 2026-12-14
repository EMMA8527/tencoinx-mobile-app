import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import type { ThemeColorKey } from '@/constants/colors';
import { layout, radii } from '@/constants/layout';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export interface IconButtonProps {
  icon: LucideIcon;
  /** Says what the button does: "Hide balances", "Notifications, 3 unread". */
  accessibilityLabel: string;
  onPress: () => void;
  /** Icon colour token. Defaults to `text`. */
  color?: ThemeColorKey;
  /** `well`: 40 pt `surfaceLight` square with a hairline. `plain`: just the icon. */
  variant?: 'well' | 'plain';
  /** `round` is the back button on screens with no title bar (sign-up, log in). Default `square`. */
  shape?: 'square' | 'round';
  /** Notification count; hidden at 0, "99+" above 99. */
  badge?: number;
  /** Toggle buttons report their state to screen readers. */
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Drawn at 40 pt, hit at 44 pt (the AA override for the reference's 32 pt buttons). */
export function IconButton({
  icon: Icon,
  accessibilityLabel,
  onPress,
  color = 'text',
  variant = 'well',
  shape = 'square',
  badge = 0,
  selected,
  style,
  testID,
}: IconButtonProps) {
  const { colors } = useTheme();

  return (
    <PressableScale
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={selected === undefined ? undefined : { selected }}
      onPress={onPress}
      style={[styles.hit, style]}
      contentStyle={[
        styles.drawn,
        variant === 'well'
          ? { backgroundColor: colors.surfaceLight, borderColor: colors.border, borderWidth: layout.hairline }
          : null,
        // White on the light auth screens, as drawn in CreateAccountScreen
        shape === 'round' ? [styles.round, { backgroundColor: colors.surface }] : null,
      ]}
    >
      <Icon size={variant === 'well' ? 20 : 22} color={colors[color]} strokeWidth={1.75} />
      {badge > 0 ? (
        <View style={[styles.badge, { backgroundColor: colors.primary, borderColor: colors.background }]}>
          <Text variant="tab" color="onPrimary" importantForAccessibility="no">
            {badge > 99 ? '99+' : String(badge)}
          </Text>
        </View>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  hit: {
    width: layout.touchTarget,
    height: layout.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawn: {
    width: layout.headerButton,
    height: layout.headerButton,
    borderRadius: radii.headerButton,
    alignItems: 'center',
    justifyContent: 'center',
  },
  round: { borderRadius: radii.full },
  badge: {
    position: 'absolute',
    top: -6,
    right: -6,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: radii.full,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
