import React, { useCallback, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Hourglass, Mail } from 'lucide-react-native';
import { Button } from '@/components/ui/Button';
import { CodeInput } from '@/components/ui/CodeInput';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { FormScreen } from '@/components/ui/FormScreen';
import { InfoLine } from '@/components/ui/InfoLine';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { NoticeCard } from '@/components/ui/NoticeCard';
import { PinPad } from '@/components/ui/PinPad';
import { requestErrorText, requestOutcome } from '@/components/ui/requestError';
import { ResultState } from '@/components/ui/ResultState';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { Text } from '@/components/ui/Text';
import { StepBack } from '@/components/verification/flow/StepBack';
import { spacing } from '@/constants/layout';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/useToast';
import { api } from '@/services/api';
import { maskEmail } from '@/utils/helper';

type Step = 'request' | 'code' | 'new-pin' | 'repeat-pin' | 'done' | 'unknown';

const CODE_LENGTH = 6;
const RESEND_MS = 60_000;

/** The server's hold after a reset (tencoinx-backend withdrawal-hold.guard.ts). Buying and receiving are not held. */
const HOLD_TEXT = "For 12 hours after the reset you can't withdraw, send money, send crypto or sell. This protects you if someone else reset it.";

/** A forgotten transaction PIN: a code by email, then the new PIN twice. Code and PINs live in this screen's state only. */
export default function ResetPinScreen() {
  const { user, userProfile, resetPin } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const email = userProfile?.email || user?.email || '';

  const [step, setStep] = useState<Step>('request');
  const [code, setCode] = useState('');
  const [newPin, setNewPin] = useState('');
  const [repeatPin, setRepeatPin] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [pinError, setPinError] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [resendAt, setResendAt] = useState<number | null>(null);
  const [sending, setSending] = useState(false);
  const [saving, setSaving] = useState(false);
  const inFlight = useRef(false);

  const clearSecrets = useCallback(() => {
    setCode('');
    setNewPin('');
    setRepeatPin('');
  }, []);

  // Leaving the screen, even for one opened on top of it, ends the attempt
  useFocusEffect(
    useCallback(
      () => () => {
        clearSecrets();
        setStep((current) => (current === 'new-pin' || current === 'repeat-pin' ? 'code' : current));
      },
      [clearSecrets],
    ),
  );

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const back = () => {
    if (inFlight.current) return;
    setPinError(null);
    if (step === 'repeat-pin') {
      setNewPin('');
      setRepeatPin('');
      setStep('new-pin');
    } else if (step === 'new-pin') {
      setNewPin('');
      setStep('code');
    } else if (step === 'code') {
      clearSecrets();
      setCodeError(null);
      setSendError(null);
      setStep('request');
    } else {
      leave();
    }
  };

  const sendCode = async (again: boolean) => {
    if (inFlight.current || !email) return;
    inFlight.current = true;
    setSending(true);
    setSendError(null);
    try {
      // Not AuthContext.forgotPin: it turns every failure into a resolved answer, so a code that was never sent looks sent
      await api.user.forgotPin(email);
      setResendAt(Date.now() + RESEND_MS);
      clearSecrets();
      setCodeError(null);
      setStep('code');
      if (again) toast('New code sent');
    } catch (error) {
      setSendError(requestErrorText(error, 'We could not send the code. Check your connection, then try again.'));
    } finally {
      inFlight.current = false;
      setSending(false);
    }
  };

  const save = async (repeated: string) => {
    if (inFlight.current) return;
    if (repeated !== newPin) {
      setRepeatPin('');
      setPinError('The PINs do not match. Enter your new PIN again.');
      return;
    }
    inFlight.current = true;
    setSaving(true);
    try {
      await resetPin({ email, code, pin: newPin, confirmPin: repeated });
      setStep('done');
    } catch (error) {
      if (requestOutcome(error) === 'unknown') {
        setStep('unknown');
      } else {
        setCodeError(requestErrorText(error, 'Enter the code again.'));
        setStep('code');
      }
    } finally {
      clearSecrets();
      inFlight.current = false;
      setSaving(false);
    }
  };

  if (step === 'done') {
    return (
      <>
        <StepBack active={false} onBack={leave} />
        <ResultState
          status="success"
          title="PIN reset"
          body="Use your new PIN from now on. To protect your money, you can't withdraw, send money, send crypto or sell for the next 12 hours. Everything else works as usual."
          primary={{ label: 'Done', onPress: leave }}
          testID="pin-reset-done"
        />
      </>
    );
  }

  if (step === 'unknown') {
    return (
      <>
        <StepBack active={false} onBack={leave} />
        <ResultState
          status="pending"
          title="We could not confirm the change"
          body="The connection dropped before we got an answer, so your PIN may already be the new one. Try your new PIN first. If it does not work, ask for another code. If the PIN was reset, you can't withdraw, send or sell for 12 hours."
          primary={{ label: 'Done', onPress: leave }}
          secondary={{ label: 'Get another code', onPress: () => setStep('request') }}
          testID="pin-reset-unknown"
        />
      </>
    );
  }

  if (step === 'new-pin' || step === 'repeat-pin') {
    const repeating = step === 'repeat-pin';
    return (
      <>
        <StepBack active onBack={back} />
        <Screen
          testID="pin-entry"
          header={<ScreenBar title={repeating ? 'Repeat your new PIN' : 'Choose a new PIN'} onBack={saving ? undefined : back} />}
          contentStyle={styles.pin}
        >
          <Text color="textSecondary" align="center">
            {repeating
              ? 'Enter the same 4 digits again.'
              : '4 digits. Avoid your birthday and easy runs such as 1234 or 0000.'}
          </Text>
          <PinPad
            key={step}
            value={repeating ? repeatPin : newPin}
            onChange={(pin) => {
              if (repeating) setRepeatPin(pin);
              else setNewPin(pin);
              if (pinError && pin) setPinError(null);
            }}
            onComplete={(pin) => {
              if (repeating) void save(pin);
              else setStep('repeat-pin');
            }}
            error={pinError}
            busy={saving}
            busyLabel="Saving your new PIN"
            testID="new-pin"
          />
          {repeating ? (
            <InfoLine
              icon={Hourglass}
              text="Saving this PIN starts a 12-hour wait before you can withdraw, send or sell."
              testID="pin-hold-reminder"
            />
          ) : null}
        </Screen>
      </>
    );
  }

  if (step === 'code') {
    return (
      <>
        <StepBack active onBack={back} />
        <FormScreen
          key="code"
          testID="pin-code"
          header={<ScreenBar title="Enter the code" onBack={back} />}
          footer={
            <Button
              label="Continue"
              onPress={() => setStep('new-pin')}
              disabled={code.length !== CODE_LENGTH || sending}
              testID="pin-code-continue"
            />
          }
        >
          <Text color="textSecondary">Enter the 6-digit code we emailed to {maskEmail(email)}. Check your spam folder too.</Text>
          <CodeInput
            value={code}
            onChange={(next) => {
              setCode(next);
              if (codeError) setCodeError(null);
            }}
            label="Code"
            error={codeError}
            disabled={sending}
            autoFocus
            resend={{ availableAt: resendAt, onResend: () => void sendCode(true), sending }}
            testID="pin-otp"
          />
          {sendError ? <ErrorBanner message={sendError} /> : null}
        </FormScreen>
      </>
    );
  }

  return (
    <>
      <StepBack active={false} onBack={leave} />
      <FormScreen
        key="request"
        testID="pin-request"
        header={<ScreenBar title="Reset PIN" onBack={leave} />}
        footer={
          <>
            {sendError ? <ErrorBanner message={sendError} /> : null}
            <Button
              label="Send code"
              onPress={() => void sendCode(false)}
              loading={sending}
              disabled={!email}
              testID="send-otp-btn"
            />
          </>
        }
      >
        <Text color="textSecondary">We email you a 6-digit code, then you choose a new transaction PIN.</Text>
        <ListGroup>
          <ListRow icon={Mail} title={maskEmail(email)} subtitle="Your account email" />
        </ListGroup>
        <NoticeCard icon={Hourglass} title="Money waits for 12 hours" body={HOLD_TEXT} testID="pin-hold" />
        <InfoLine text="Remember your current PIN? Change it in your profile instead, with no wait. It keeps working until you save a new one." />
      </FormScreen>
    </>
  );
}

const styles = StyleSheet.create({ pin: { gap: spacing.xxl, paddingTop: spacing.lg } });
