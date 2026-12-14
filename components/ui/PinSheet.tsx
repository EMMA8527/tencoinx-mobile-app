import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View } from 'react-native';
import { Clock } from 'lucide-react-native';
import {
  authenticateWithBiometrics,
  getBiometricCapability,
  isBiometricEnabled,
  type BiometricCapability,
} from '@/utils/biometric';
import { spacing } from '@/constants/layout';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { NoticeCard } from './NoticeCard';
import { PinPad } from './PinPad';
import { requestErrorText, requestOutcome } from './requestError';
import { Text } from './Text';

export interface PinSheetProps {
  visible: boolean;
  /** Never called while a request is running. */
  onClose: () => void;
  /** Runs after the sheet has left the screen: navigate to the result here. */
  onClosed?: () => void;
  /** What is being approved: "Confirm withdrawal". */
  title: string;
  /** Already formatted, with its currency: "₦5,010.00". */
  amount?: string;
  /** "To Ada O••• · GTBank •• 4821", masked exactly as the server sends it. */
  recipient?: string;
  /** More detail under the recipient: the fee, the total, the network. */
  children?: React.ReactNode;
  /**
   * Sends the request with the PIN. Return its promise.
   * - Resolves: set `visible` to false. The pad stays locked until the sheet closes, so it cannot be sent twice.
   * - Rejects because the server refused (wrong PIN, locked out, low balance): its message shows and the dots clear.
   * - Rejects with no clear answer (no connection, timeout, 5xx): see `onUnknownOutcome`.
   * Use the same idempotency key for every try at the same action.
   */
  onSubmit: (pin: string) => Promise<void>;
  /**
   * The request may or may not have gone through. Close the sheet and show `ResultState` as pending. Without this, the
   * sheet itself says that it is being checked and takes the pad away.
   */
  onUnknownOutcome?: (error: unknown) => void;
  /**
   * Approves with the phone's biometrics instead of the PIN; runs only after the phone confirms the person. Leave it
   * out until the server has a way to accept it: today every money endpoint needs the PIN.
   */
  onBiometricSubmit?: () => Promise<void>;
  /** Adds "Forgot your PIN?". */
  onForgotPin?: () => void;
  /** Default 4. */
  length?: number;
  testID?: string;
}

/** `done` and `unknown` (no clear answer): nothing more can be sent until the sheet is opened again. */
type Phase = 'entry' | 'sending' | 'done' | 'unknown';

/** Approves one money action with the transaction PIN. The PIN lives in this component's state only. */
export function PinSheet({
  visible,
  onClose,
  onClosed,
  title,
  amount,
  recipient,
  children,
  onSubmit,
  onUnknownOutcome,
  onBiometricSubmit,
  onForgotPin,
  length = 4,
  testID,
}: PinSheetProps) {
  const [pin, setPin] = useState('');
  const [phase, setPhase] = useState<Phase>('entry');
  const [error, setError] = useState<string | null>(null);
  // Held here, not in the sheet's body: closing and reopening during a request must not allow a second one
  const inFlight = useRef(false);
  const biometric = useEnabledBiometric(visible && onBiometricSubmit !== undefined);

  // Opening and closing both wipe the digits. A request still running from before keeps the pad locked.
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    setPin('');
    if (visible) {
      setError(null);
      if (phase !== 'sending') setPhase('entry');
    }
  }

  const send = async (request: () => Promise<void>) => {
    if (inFlight.current || phase !== 'entry') return;
    inFlight.current = true;
    setError(null);
    setPhase('sending');
    try {
      await request();
      setPhase('done');
    } catch (failure) {
      if (requestOutcome(failure) === 'unknown') {
        setPhase('unknown');
        if (onUnknownOutcome) onUnknownOutcome(failure);
        else if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility('This is still being checked');
      } else {
        setPhase('entry');
        setError(requestErrorText(failure, "That didn't go through. Try again."));
      }
    } finally {
      inFlight.current = false;
      setPin('');
    }
  };

  const approveWithBiometrics = async () => {
    if (!onBiometricSubmit || inFlight.current) return;
    if (await authenticateWithBiometrics(title)) await send(onBiometricSubmit);
  };

  const changePin = (next: string) => {
    if (error) setError(null);
    setPin(next);
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      onClosed={onClosed}
      title={title}
      dismissible={phase !== 'sending'}
      testID={testID}
      contentStyle={styles.content}
      footer={phase === 'unknown' ? <Button label="Close" variant="secondary" onPress={onClose} /> : undefined}
    >
      {amount || recipient || children ? (
        <View style={styles.summary}>
          {amount ? (
            <Text variant="display" align="center" numberOfLines={1} adjustsFontSizeToFit>
              {amount}
            </Text>
          ) : null}
          {recipient ? (
            <Text color="textSecondary" align="center">
              {recipient}
            </Text>
          ) : null}
          {children}
        </View>
      ) : null}
      {phase === 'unknown' ? (
        <View accessibilityLiveRegion="polite">
          <NoticeCard
            icon={Clock}
            title="This is still being checked"
            body="We didn't get an answer, so it may have gone through. Look in your transactions before you try again."
          />
        </View>
      ) : (
        <>
          <PinPad
            title="Enter your transaction PIN"
            value={pin}
            onChange={changePin}
            onComplete={(entered) => void send(() => onSubmit(entered))}
            length={length}
            error={error}
            busy={phase === 'sending'}
            busyLabel="Sending your request"
            disabled={phase === 'done'}
            biometric={
              biometric
                ? { label: biometric.label, kind: biometric.kind, onPress: () => void approveWithBiometrics() }
                : undefined
            }
            testID={testID ? `${testID}-pad` : undefined}
          />
          {onForgotPin ? (
            <Button
              label="Forgot your PIN?"
              variant="text"
              onPress={onForgotPin}
              disabled={phase === 'sending'}
              style={styles.forgot}
              testID={testID ? `${testID}-forgot` : undefined}
            />
          ) : null}
        </>
      )}
    </BottomSheet>
  );
}

/** The phone's biometrics when it has them, the person enrolled, and they turned them on in Settings. */
function useEnabledBiometric(wanted: boolean): BiometricCapability | null {
  const [capability, setCapability] = useState<BiometricCapability | null>(null);
  useEffect(() => {
    if (!wanted) {
      setCapability(null);
      return undefined;
    }
    let active = true;
    // Neither helper rejects: both report "not available" on failure
    void Promise.all([getBiometricCapability(), isBiometricEnabled()]).then(([found, enabled]) => {
      if (active) setCapability(enabled && found.available && found.enrolled ? found : null);
    });
    return () => {
      active = false;
    };
  }, [wanted]);
  return capability;
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg, paddingBottom: spacing.sm },
  summary: { alignItems: 'center', gap: spacing.xs },
  forgot: { alignSelf: 'center' },
});
