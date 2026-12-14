import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { layout, spacing } from '@/constants/layout';
import { IconWell } from '@/components/ui/IconWell';
import { Text } from '@/components/ui/Text';

export interface AdviceRowProps {
  icon: LucideIcon;
  title: string;
  /** A sentence or two. It wraps: advice is read, not scanned. */
  body: string;
}

/** A line of advice in a ListGroup: an icon well, a short title and the reason or the how, wrapped in full. */
export function AdviceRow({ icon, title, body }: AdviceRowProps) {
  return (
    <View accessible accessibilityLabel={`${title}. ${body}`} style={styles.row}>
      <IconWell icon={icon} />
      <View style={styles.copy}>
        <Text variant="bodyStrong" importantForAccessibility="no">
          {title}
        </Text>
        <Text variant="caption" color="textSecondary" importantForAccessibility="no">
          {body}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    minHeight: layout.listRowHeight,
    paddingVertical: spacing.md,
    paddingHorizontal: layout.cardPadding,
  },
  copy: { flex: 1, minWidth: 0, gap: 2 },
});
