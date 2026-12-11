import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii } from '@/constants/layout';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export interface ActionTileProps {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  /** Feature off or offline: 40% opacity. The tile stays tappable so `onPress` can explain why in a toast. */
  disabled?: boolean;
  accessibilityHint?: string;
  testID?: string;
}

/** One of five equal tiles in a row: surface, hairline, radius 14, a 40 pt gold ring with a 20 pt gold icon. */
export function ActionTile({ icon: Icon, label, onPress, disabled = false, accessibilityHint, testID }: ActionTileProps) {
  const { colors } = useTheme();

  return (
    <PressableScale
      testID={testID}
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      onPress={onPress}
      haptic={!disabled}
      style={styles.tile}
      contentStyle={[
        styles.content,
        { backgroundColor: colors.surface, borderColor: colors.border },
        disabled ? styles.disabled : null,
      ]}
    >
      <View style={[styles.ring, { borderColor: colors.tint }]}>
        <Icon size={20} color={colors.tint} strokeWidth={1.75} />
      </View>
      <Text
        variant="bodyStrong"
        align="center"
        numberOfLines={1}
        ellipsizeMode="clip"
        adjustsFontSizeToFit
        minimumFontScale={0.85}
      >
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1 },
  content: {
    // The reference tile is ~70 pt; a 40 pt ring plus the label needs a little more
    minHeight: layout.tileHeight + 8,
    borderRadius: radii.tile,
    borderWidth: layout.hairline,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 2,
  },
  ring: {
    width: layout.tileIconRing,
    height: layout.tileIconRing,
    borderRadius: radii.full,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.4 },
});
