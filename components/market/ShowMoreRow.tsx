import React from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout } from '@/constants/layout';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';

export interface ShowMoreRowProps {
  label: string;
  /** The next page is on its way: shows progress and ignores presses. */
  loading: boolean;
  onPress: () => void;
}

/** A full-width row at the end of a table, in gold text. */
export function ShowMoreRow({ label, loading, onPress }: ShowMoreRowProps) {
  const { colors } = useTheme();
  return (
    <PressableScale
      accessibilityLabel={loading ? 'Loading more coins' : label}
      accessibilityState={{ busy: loading }}
      disabled={loading}
      onPress={onPress}
      contentStyle={styles.row}
    >
      {loading ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        <Text variant="bodyStrong" color="primaryLight">
          {label}
        </Text>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: layout.touchTarget, alignItems: 'center', justifyContent: 'center' },
});
