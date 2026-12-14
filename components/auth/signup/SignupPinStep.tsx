import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { InfoLine } from '@/components/ui/InfoLine';
import { PinPad } from '@/components/ui/PinPad';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { Text } from '@/components/ui/Text';
import { layout, spacing } from '@/constants/layout';
import { typography } from '@/constants/typography';

export interface SignupPinStepProps {
  busy: boolean;
  onBack: () => void;
  /** Both entries matched. */
  onConfirmed: (pin: string) => void;
}

const SLOW_AFTER_MS = 8000;

/** Choose a PIN, then type it again. The digits stay in this component until they match. */
export function SignupPinStep({ busy, onBack, onConfirmed }: SignupPinStepProps) {
  const [first, setFirst] = useState<string | null>(null);
  const [digits, setDigits] = useState('');
  const [error, setError] = useState<string | null>(null);
  const slow = useSlow(busy);
  const confirming = first !== null;

  const complete = (pin: string) => {
    if (first === null) {
      setFirst(pin);
      setDigits('');
      return;
    }
    if (pin !== first) {
      setFirst(null);
      setDigits('');
      setError('The PINs do not match. Choose your PIN again.');
      return;
    }
    onConfirmed(pin);
  };

  const back = () => {
    if (busy) return;
    setDigits('');
    setError(null);
    if (confirming) setFirst(null);
    else onBack();
  };

  return (
    <Screen header={<ScreenBar title={confirming ? 'Confirm your PIN' : 'Create your PIN'} onBack={busy ? undefined : back} />} contentStyle={styles.body}>
      <Text color="textSecondary" align="center" style={styles.copy}>
        {confirming
          ? 'Enter the same 4 digits again.'
          : 'Choose 4 digits. You enter this PIN to approve payments, withdrawals and trades.'}
      </Text>
      <PinPad
        value={digits}
        onChange={(next) => {
          setDigits(next);
          if (next.length > 0) setError(null);
        }}
        onComplete={complete}
        error={error}
        busy={busy}
        busyLabel={slow ? 'Still working. Keep this screen open.' : 'Creating your account'}
        testID="signup-pin"
      />
      <View style={styles.note}>
        <InfoLine text="Do not share it with anyone, even someone who says they work for TENCOINX." />
      </View>
    </Screen>
  );
}

/** True once `active` has lasted long enough that silence would look like a frozen screen. */
function useSlow(active: boolean): boolean {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!active) return undefined;
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [active]);
  return slow;
}

const styles = StyleSheet.create({
  body: { flexGrow: 1, justifyContent: 'center', gap: spacing.xxl, paddingTop: spacing.lg, paddingHorizontal: layout.screenPadding },
  // Two lines in both steps, so the keys stay where they were when the second step starts
  copy: { minHeight: 2 * (typography.body.lineHeight ?? 0) },
  note: { paddingHorizontal: spacing.lg },
});
