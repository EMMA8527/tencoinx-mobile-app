import React from 'react';
import { StyleSheet, View } from 'react-native';
import { spacing } from '@/constants/layout';
import { Text } from '@/components/ui/Text';
import { addressGroups } from './address';

export interface AddressGroupsProps {
  address: string;
  /** What screen readers say before the address: "Recipient's address". */
  label: string;
  align?: 'left' | 'center';
}

/**
 * The whole address in groups of four, so two addresses can be compared by eye. The start and the end are gold, because
 * that is where people look first. Screen readers hear it in the same groups.
 */
export function AddressGroups({ address, label, align = 'left' }: AddressGroupsProps) {
  const groups = addressGroups(address);
  const last = groups.length - 1;
  // A short last group ("v8") takes the one before it along
  const goldFrom = (groups[last]?.length ?? 0) < 4 ? last - 1 : last;
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${groups.map((group) => group.split('').join(' ')).join(', ')}`}
      style={[styles.groups, align === 'center' ? styles.center : null]}
    >
      {groups.map((group, index) => (
        <Text
          key={index}
          variant="figure"
          color={index === 0 || index >= goldFrom ? 'primaryLight' : 'text'}
          importantForAccessibility="no"
        >
          {group}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  groups: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.md, rowGap: spacing.xs },
  center: { justifyContent: 'center' },
});
