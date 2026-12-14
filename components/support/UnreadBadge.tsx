import React from 'react';
import { StyleSheet, View } from 'react-native';
import { radii } from '@/constants/layout';
import { useTheme } from '@/contexts/ThemeContext';
import { Text } from '@/components/ui/Text';

/** The count of new answers: a gold pill with the number, "99+" above 99. Decorative: the row it sits in says it in words. */
export function UnreadBadge({ count }: { count: number }) {
  const { colors } = useTheme();
  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={[styles.badge, { backgroundColor: colors.primary }]}>
      <Text variant="captionStrong" color="onPrimary" tabular>
        {count > 99 ? '99+' : String(count)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { minWidth: 22, height: 22, paddingHorizontal: 6, borderRadius: radii.full, alignItems: 'center', justifyContent: 'center' },
});
