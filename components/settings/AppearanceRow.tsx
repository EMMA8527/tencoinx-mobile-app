import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Palette } from 'lucide-react-native';
import { useTheme, type ThemePreference } from '@/contexts/ThemeContext';
import { layout, spacing } from '@/constants/layout';
import { IconWell } from '@/components/ui/IconWell';
import { SegmentedControl, type Segment } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';

const SEGMENTS: readonly Segment<ThemePreference>[] = [
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
  { value: 'system', label: 'Auto', accessibilityLabel: 'Match my phone' },
];

/** Dark, light, or Auto: whichever the phone is set to. */
export function AppearanceRow() {
  const { themePreference, setThemePreference } = useTheme();

  return (
    <View style={styles.row}>
      <IconWell icon={Palette} />
      <Text variant="bodyStrong" style={styles.title}>
        Appearance
      </Text>
      <View style={styles.control}>
        <SegmentedControl
          segments={SEGMENTS}
          value={themePreference}
          onChange={setThemePreference}
          kind="radiogroup"
          accessibilityLabel="Appearance"
          testID="settings-appearance"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: layout.listRowHeight,
    paddingVertical: spacing.sm,
    paddingHorizontal: layout.cardPadding,
  },
  title: { flex: 1 },
  control: { width: 192 },
});
