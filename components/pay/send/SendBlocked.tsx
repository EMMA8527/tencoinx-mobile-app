import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';

export interface SendBlockedProps {
  icon: LucideIcon;
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
  onBack: () => void;
}

/** Sending is not available at all: why, and the one thing that opens it. */
export function SendBlocked({ onBack, ...reason }: SendBlockedProps) {
  return (
    <Screen testID="send-blocked" header={<ScreenBar title="Send money" onBack={onBack} />}>
      <View style={styles.center}>
        <EmptyState {...reason} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flexGrow: 1, justifyContent: 'center' },
});
