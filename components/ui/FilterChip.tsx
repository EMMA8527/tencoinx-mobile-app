import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii } from '@/constants/layout';
import { GoldWash } from './GoldWash';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export interface FilterChipProps {
  label: string;
  icon?: LucideIcon;
  /** On: the gold wash, `primaryBorder` and a `primaryLight` label. Never a solid gold fill. */
  selected: boolean;
  onPress: () => void;
  /**
   * `radio` for a single-choice row (the checked state is announced), `button` for a chip that opens something
   * or toggles one filter (the selected state is announced).
   */
  role?: 'radio' | 'button';
  /** Longer screen-reader name, e.g. "Gainers, top performing coins". Defaults to the label. */
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

/** A pill drawn 32 tall, hit at 44 top and bottom. Keep labels to one or two words in sentence case. */
export function FilterChip({
  label,
  icon: Icon,
  selected,
  onPress,
  role = 'button',
  accessibilityLabel,
  accessibilityHint,
  testID,
}: FilterChipProps) {
  const { colors } = useTheme();
  const tint = selected ? colors.tint : colors.textSecondary;

  return (
    <PressableScale
      testID={testID}
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={role === 'radio' ? { checked: selected } : { selected }}
      onPress={onPress}
      // 32 drawn plus 6 above and below reaches the 44 target; chips sit 8 apart so hit areas never overlap sideways
      hitSlop={{ top: 6, bottom: 6, left: 2, right: 2 }}
      contentStyle={[
        styles.chip,
        { backgroundColor: colors.surface, borderColor: selected ? colors.primaryBorder : colors.border },
      ]}
    >
      {selected ? <GoldWash /> : null}
      <View style={[styles.inner, Icon ? styles.withIcon : null]}>
        {Icon ? <Icon size={16} color={tint} strokeWidth={1.75} /> : null}
        <Text variant="bodyStrong" color={selected ? 'primaryLight' : 'text'} numberOfLines={1}>
          {label}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    height: layout.chipHeight,
    borderRadius: radii.full,
    borderWidth: layout.hairline,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  inner: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12 },
  // 10 on the icon side, 12 on the other
  withIcon: { paddingLeft: 10 },
});
