import React, { useCallback, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { layout, spacing } from '@/constants/layout';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/Button';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { PinPad } from '@/components/ui/PinPad';
import { Text } from '@/components/ui/Text';
import { AuthScreen } from './AuthScreen';
import { maskEmail } from './authText';
import { FailureBanner, RequestStatus } from './RequestNotes';
import { SignUpLink } from './SignUpLink';
import { useAuthRequest } from './useAuthRequest';
import { useClearSecrets } from './useClearSecrets';
import { useRememberedAccount } from './useRememberedAccount';

/** Below this window height the whole keypad only fits without the brand above it (iPhone SE: 667). */
const SHORT_SCREEN = 760;

export interface PinStepProps {
  /** Shown above the pad, e.g. that the last session ended. */
  notice?: React.ReactNode;
  onSignedIn: () => void;
  /** Same account, with its password. */
  onUsePassword: () => void;
  /** The phone has forgotten the account. */
  onAccountForgotten: () => void;
}

/** A returning customer: the PIN, or the phone's biometrics when they can finish a log-in. */
export function PinStep({ notice, onSignedIn, onUsePassword, onAccountForgotten }: PinStepProps) {
  const { loginWithPin, loginWithBiometric, clearLocalAppData } = useAuth();
  const { height } = useWindowDimensions();
  const account = useRememberedAccount();
  const request = useAuthRequest();
  const [pin, setPin] = useState('');
  const [biometricMissed, setBiometricMissed] = useState(false);
  const [switching, setSwitching] = useState(false);
  const switchConfirmed = useRef(false);
  useClearSecrets(useCallback(() => setPin(''), []));

  const submit = async (value: string) => {
    setBiometricMissed(false);
    const reply = await request.run(() => loginWithPin(value));
    setPin('');
    if (reply?.success) onSignedIn();
  };

  const unlockWithBiometrics = async () => {
    setPin('');
    request.clearFailure();
    setBiometricMissed(false);
    if (await loginWithBiometric()) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onSignedIn();
    } else {
      setBiometricMissed(true);
    }
  };

  // Forgetting the account replaces this step, so it waits until the sheet has left the screen
  const onSwitchClosed = async () => {
    if (!switchConfirmed.current) return;
    switchConfirmed.current = false;
    await clearLocalAppData();
    onAccountForgotten();
  };

  const pinLocked = request.failure?.kind === 'pinLocked';
  const email = account?.email ? maskEmail(account.email) : null;
  const biometric = account?.biometric;

  return (
    <>
      <AuthScreen title="Welcome back" busy={request.busy} compact={height < SHORT_SCREEN} testID="login-pin">
        <View style={styles.account}>
          {email ? (
            <Text color="textSecondary" numberOfLines={1} style={styles.email}>
              {email}
            </Text>
          ) : null}
          <Button
            label="Not you?"
            accessibilityLabel="Not you? Use another account"
            variant="text"
            onPress={() => setSwitching(true)}
            disabled={request.busy}
            testID="login-switch-account"
          />
        </View>
        {notice}
        {pinLocked ? (
          <>
            <FailureBanner message={request.failure?.message} />
            <Button label="Use password" onPress={onUsePassword} testID="login-use-password" />
          </>
        ) : (
          <>
            <PinPad
              title="Enter your PIN"
              value={pin}
              onChange={setPin}
              onComplete={(value) => void submit(value)}
              busy={request.busy}
              disabled={request.waitSeconds > 0}
              error={request.failure?.message ?? null}
              biometric={
                biometric
                  ? { label: biometric.label, kind: biometric.kind, onPress: () => void unlockWithBiometrics() }
                  : undefined
              }
              testID="login-pin-pad"
            />
            <RequestStatus request={request} />
            {biometricMissed && biometric ? (
              <Text color="textSecondary" align="center" accessibilityLiveRegion="polite">
                {biometric.label} {"didn't finish. Enter your PIN instead."}
              </Text>
            ) : null}
            <Button
              label="Use password instead"
              variant="text"
              onPress={onUsePassword}
              style={styles.center}
              disabled={request.busy}
              testID="login-use-password"
            />
          </>
        )}
        <SignUpLink disabled={request.busy} />
      </AuthScreen>
      <ConfirmSheet
        visible={switching}
        onClose={() => setSwitching(false)}
        onClosed={() => void onSwitchClosed()}
        title="Use another account?"
        body={`This phone will forget ${email ?? 'this account'} and its app settings. The account itself stays as it is: log in with its email and password at any time.`}
        confirmLabel="Use another account"
        onConfirm={() => {
          switchConfirmed.current = true;
          setSwitching(false);
        }}
        testID="login-switch"
      />
    </>
  );
}

const styles = StyleSheet.create({
  account: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minHeight: layout.touchTarget, marginTop: -spacing.md },
  email: { flexShrink: 1 },
  center: { alignSelf: 'center' },
});
