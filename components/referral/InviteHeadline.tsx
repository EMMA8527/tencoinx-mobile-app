import React from 'react';
import { StyleSheet, View } from 'react-native';
import { spacing } from '@/constants/layout';
import { Text } from '@/components/ui/Text';
import { headlineSubtitle, type ProgrammeFacts } from './programme';

export interface InviteHeadlineProps {
  facts: ProgrammeFacts;
}

/** "Invite friends, earn 20%": the screen's one display line, with the rate in gold. */
export function InviteHeadline({ facts }: InviteHeadlineProps) {
  return (
    <View style={styles.wrap}>
      <Text variant="display" accessibilityRole="header">
        Invite friends, earn <Text variant="display" color="primaryLight">{`${facts.ratePercent}%`}</Text>
      </Text>
      <Text variant="body" color="textSecondary">
        {headlineSubtitle(facts)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm, paddingTop: spacing.xs },
});
