import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii } from '@/constants/layout';
import { Button } from './Button';
import { Text } from './Text';

export interface EmptyStateProps {
  icon: LucideIcon;
  /** What is missing, in plain words: "No crypto yet". */
  title: string;
  /** One line on what to do about it. */
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
}

/** One icon in a gold ring, a headline saying what is missing, and the one action that fills it. */
export function EmptyState({ icon: Icon, title, body, actionLabel, onAction }: EmptyStateProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      <View style={[styles.ring, { borderColor: colors.tint, backgroundColor: colors.primarySoft }]}>
        <Icon size={24} color={colors.tint} strokeWidth={1.75} />
      </View>
      <Text variant="headline" align="center">
        {title}
      </Text>
      {body ? (
        <Text variant="caption" color="textSecondary" align="center">
          {body}
        </Text>
      ) : null}
      {actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} fullWidth={false} style={styles.action} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 8, paddingVertical: 20, paddingHorizontal: layout.screenPadding },
  ring: {
    width: 56,
    height: 56,
    borderRadius: radii.full,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  action: { alignSelf: 'center', marginTop: 8 },
});
