import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Button } from '@/components/ui/Button';
import { IconWell } from '@/components/ui/IconWell';
import { StatusChip, type StatusChipProps } from '@/components/ui/StatusChip';
import { Text } from '@/components/ui/Text';
import { layout, spacing } from '@/constants/layout';

export interface StepItemProps {
  icon: LucideIcon;
  title: string;
  status: StatusChipProps;
  /** What the step unlocks, or what it is for. */
  body: string;
  /** Server figures ("Up to ₦50,000.00 a day"). */
  limits?: string | null;
  /** What is saved: the masked number, the address. */
  detail?: string | null;
  action?: { label: string; accessibilityLabel: string; onPress: () => void };
}

/** One verification step: its state, what it unlocks, and the limits that come with it. */
export function StepItem({ icon, title, status, body, limits, detail, action }: StepItemProps) {
  return (
    <View style={styles.row}>
      <IconWell icon={icon} tone={status.tone === 'success' ? 'success' : 'neutral'} />
      <View style={styles.copy}>
        <View style={styles.head}>
          <Text variant="headline" style={styles.title}>
            {title}
          </Text>
          {/* The chip aligns itself to the top of its parent */}
          <View>
            <StatusChip {...status} />
          </View>
        </View>
        {detail ? <Text tabular>{detail}</Text> : null}
        <Text color="textSecondary">{body}</Text>
        {limits ? (
          <Text variant="bodyStrong" tabular>
            {limits}
          </Text>
        ) : null}
        {action ? (
          <Button
            variant="text"
            label={action.label}
            accessibilityLabel={action.accessibilityLabel}
            onPress={action.onPress}
            style={styles.action}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md, padding: layout.cardPadding },
  copy: { flex: 1, gap: spacing.xs },
  head: { minHeight: spacing.xxxl, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { flex: 1 },
  // The text button's own side padding is pulled back so its label lines up with the copy
  action: { marginLeft: -spacing.sm, marginBottom: -spacing.sm },
});
