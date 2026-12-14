import React, { useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { PinPad } from '@/components/ui/PinPad';
import { useToast } from '@/hooks/useToast';
import { spacing } from '@/constants/layout';
import { wrongSecret } from './profileErrors';
import type { ProfileActions } from './useProfileActions';
import { useSheetForm } from './useSheetForm';

type PinStep = 'current' | 'next' | 'again';

const STEP_TITLE: Record<PinStep, string> = {
  current: 'Enter your current PIN',
  next: 'Choose a new 4-digit PIN',
  again: 'Enter the new PIN again',
};

const EMPTY: Record<PinStep, string> = { current: '', next: '', again: '' };

const RULES = [
  wrongSecret('current', "That isn't your current PIN."),
  { field: 'next', match: /must be different|pins? (do not match|must be exactly)/i },
] as const;

interface ChangePinSheetProps {
  visible: boolean;
  onClose: () => void;
  actions: ProfileActions;
}

/** Current PIN, new PIN, new PIN again. The digits live in this component only and are wiped when it closes. */
export function ChangePinSheet({ visible, onClose, actions }: ChangePinSheetProps) {
  const router = useRouter();
  const toast = useToast();
  const [step, setStep] = useState<PinStep>('current');
  const [pins, setPins] = useState(EMPTY);
  const [problem, setProblem] = useState<string | null>(null);
  const forgot = useRef(false);

  const restart = () => {
    setStep('current');
    setPins(EMPTY);
    setProblem(null);
  };
  const { errors, busy, clearError, submit } = useSheetForm<PinStep>(visible, restart);

  const change = (value: string) => {
    setProblem(null);
    if (errors.form || errors.fields.next || errors.fields.current) clearError(step);
    setPins((now) => ({ ...now, [step]: value }));
  };

  const chooseAgain = (reason: string) => {
    setPins((now) => ({ ...now, next: '', again: '' }));
    setStep('next');
    setProblem(reason);
  };

  const complete = (entered: string) => {
    if (step === 'current') {
      setStep('next');
      return;
    }
    if (step === 'next') {
      if (entered === pins.current) chooseAgain('Choose a PIN that is different from your current one.');
      else setStep('again');
      return;
    }
    if (entered !== pins.next) {
      chooseAgain("Those PINs didn't match. Choose your new PIN again.");
      return;
    }
    void submit(
      {},
      async () => {
        try {
          await actions.changePin(pins.current, entered);
        } catch (error) {
          // Whatever went wrong, the server needs all three again
          restart();
          throw error;
        }
        onClose();
        toast('PIN changed', { tone: 'success' });
      },
      {
        rules: RULES,
        unknown: "We didn't get an answer, so your PIN may already have changed. Check your connection, then try again.",
      },
    );
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      onClosed={() => {
        if (!forgot.current) return;
        forgot.current = false;
        router.push('/profile/reset-pin');
      }}
      title="Change PIN"
      dismissible={!busy}
      contentStyle={styles.content}
      testID="pin-sheet"
    >
      <PinPad
        title={STEP_TITLE[step]}
        value={pins[step]}
        onChange={change}
        onComplete={complete}
        error={problem ?? errors.fields.current ?? errors.fields.next ?? errors.form}
        busy={busy}
        busyLabel="Changing your PIN"
        testID="pin-pad"
      />
      <Button
        label="Forgot your PIN?"
        variant="text"
        disabled={busy}
        onPress={() => {
          forgot.current = true;
          onClose();
        }}
        style={styles.forgot}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg, paddingBottom: spacing.sm },
  forgot: { alignSelf: 'center' },
});
