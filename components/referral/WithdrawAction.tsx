import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Upload } from 'lucide-react-native';
import { Button } from '@/components/ui/Button';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { spacing } from '@/constants/layout';
import { useToast } from '@/hooks/useToast';
import type { WithdrawGate } from './withdrawGate';

export interface WithdrawActionProps {
  gate: WithdrawGate;
  /** Under the button when it is open: the minimum and "Limits and fees may apply." */
  openNote: string | null;
  onWithdraw: () => void;
}

/**
 * The screen's one gold action. When it cannot be used it is dimmed, but never silent: the reason sits under it at
 * full strength, is its description for a screen reader, and a press on it says the reason again in a toast.
 */
export function WithdrawAction({ gate, openNote, onWithdraw }: WithdrawActionProps) {
  const toast = useToast();

  if (gate.kind !== 'blocked') {
    return (
      <View style={styles.wrap}>
        <Button
          label="Withdraw"
          icon={Upload}
          onPress={onWithdraw}
          loading={gate.kind === 'loading'}
          disabled={gate.kind === 'loading'}
          testID="referral-withdraw"
        />
        {openNote ? (
          <Text variant="caption" color="textSecondary" align="center">
            {openNote}
          </Text>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <View>
        {/* The dimmed button is only a picture; the press belongs to the overlay on top, which explains itself. Not nested: a button inside a button is invalid on web */}
        <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <Button label="Withdraw" icon={Upload} onPress={() => undefined} disabled />
        </View>
        <PressableScale
          accessibilityLabel="Withdraw"
          accessibilityHint={gate.message}
          accessibilityState={{ disabled: true }}
          haptic={false}
          onPress={() => toast(gate.message)}
          style={StyleSheet.absoluteFill}
          testID="referral-withdraw"
        />
      </View>
      <Text variant="caption" color="textSecondary" align="center" accessibilityLiveRegion="polite">
        {gate.message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
});
