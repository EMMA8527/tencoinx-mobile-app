import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { radii } from '@/constants/layout';
import { GoldWash } from './GoldWash';
import { Text } from './Text';

/**
 * Marks a coin listed recently: gold-toned, never blue. Sits after the ticker, on a `surface`, so the contrast holds.
 * Not a focus stop: the row's own label says "new, listed 2 hours ago".
 */
export function NewBadge() {
  const { colors } = useTheme();
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[styles.badge, { backgroundColor: colors.surface, borderColor: colors.primaryBorder }]}
    >
      <GoldWash />
      <Text variant="tab" color="primaryLight" style={styles.label}>
        NEW
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    height: 14,
    paddingHorizontal: 5,
    borderRadius: radii.full,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // 10 pt bold uppercase, 0.4 tracking
  label: { fontWeight: '700', letterSpacing: 0.4, lineHeight: 12 },
});
