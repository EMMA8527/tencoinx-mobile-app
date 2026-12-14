import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { radii } from '@/constants/layout';
import { GoldWash } from '@/components/ui/GoldWash';
import { Text } from '@/components/ui/Text';

export interface ValueChipProps {
  /** The rule's figure: "20%", "5 times", "No limit". */
  value: string;
}

/** The selected filter chip's recipe at 28 tall, for a figure on a rule. Text, not a control. */
export function ValueChip({ value }: ValueChipProps) {
  const { colors } = useTheme();
  return (
    <View style={[styles.chip, { backgroundColor: colors.surface, borderColor: colors.primaryBorder }]}>
      <GoldWash />
      <Text variant="bodyStrong" color="primaryLight" numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    height: 28,
    paddingHorizontal: 12,
    borderRadius: radii.full,
    borderWidth: 1,
    overflow: 'hidden',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
