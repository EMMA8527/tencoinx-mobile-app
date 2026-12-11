import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ArrowLeft, type LucideIcon } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout } from '@/constants/layout';
import { IconButton } from './IconButton';
import { Text } from './Text';

export interface ScreenBarAction {
  icon: LucideIcon;
  /** Says what it does: "Search coins", "Edit watchlist". */
  accessibilityLabel: string;
  onPress: () => void;
  selected?: boolean;
  testID?: string;
}

export interface ScreenBarProps {
  title: string;
  subtitle?: string;
  /** Adds a back arrow on the left. */
  onBack?: () => void;
  /** A mark before the title (the Watchlist star), decorative. */
  leading?: LucideIcon;
  action?: ScreenBarAction;
}

/** The title bar of a tab screen or a screen under one: optional back, the title and a one-line subtitle, one action. */
export function ScreenBar({ title, subtitle, onBack, leading: Leading, action }: ScreenBarProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.bar}>
      {onBack ? (
        <IconButton
          icon={ArrowLeft}
          variant="plain"
          accessibilityLabel="Go back"
          onPress={onBack}
          style={styles.back}
          testID="screenbar-back"
        />
      ) : null}
      {Leading ? <Leading size={22} color={colors.tint} strokeWidth={1.75} /> : null}
      <View style={styles.copy}>
        <Text variant="title" numberOfLines={1} accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" color="textSecondary" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {action ? (
        <IconButton
          icon={action.icon}
          variant="plain"
          accessibilityLabel={action.accessibilityLabel}
          selected={action.selected}
          onPress={action.onPress}
          testID={action.testID}
          style={styles.action}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 56,
    paddingHorizontal: layout.screenPadding,
    paddingTop: 4,
  },
  back: { marginLeft: -12 },
  copy: { flex: 1, minWidth: 0 },
  // The 44 pt target extends past the 16 pt screen edge, so the icon itself lines up with the content edge
  action: { marginRight: -10 },
});
