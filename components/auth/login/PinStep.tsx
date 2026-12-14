import React, { useCallback, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { layout, spacing } from '@/constants/layout';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/Button';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { PinPad } from '@/components/ui/PinPad';
import { Text } from '@/components/ui/Text';
import type { BiometricCapability } from '@/utils/biometric';
import { AuthScreen } from './AuthScreen';
import { maskEmail, SWITCH_ACCOUNT_TITLE, switchAccountBody } from './authText';
import { FailureBanner, RequestStatus } from './RequestNotes';
import { SignUpLink } from './SignUpLink';
import { useAuthRequest } from './useAuthRequest';
import { useClearSecrets } from './useClearSecrets';
import { useLastEmail } from './useLastEmail';

/** Below this window height the whole keypad only fits without the brand above it (iPhone SE: 667). */
const SHORT_SCREEN = 760;

export interface PinStepBiometric {
  capability: BiometricCapability;
  /** The phone or the server is checking. */
  busy: boolean;
  /** The last try did not confirm the customer. */
  missed: boolean;
  onPress: () => void;
}

export interface PinStepProps {
  /** Shown above the pad, e.g. that the last session ended. */
  notice?: React.ReactNode;
  onSignedIn?: () => void;
  /** Same account, with its password. */
  onUsePassword: () => void;
  /** The phone has forgotten the account. */
  onAccountForgotten: () => void;
  /** Set when this step opens the lock: biometrics can open it too, and the sheet and the sign-up link stay away. */
  locked?: { biometric: PinStepBiometric | null; onSwitchAccount: () => void };
}

/** A returning customer: the PIN, or the phone's biometrics when it opens a session that is still running. */
export function PinStep({ notice, onSignedIn, onUsePassword, onAccountForgotten, locked }: PinStepProps) {
  const { loginWithPin, unlockWithPin, clearLocalAppData } = useAuth();
  const { height } = useWindowDimensions();
  const lastEmail = useLastEmail();
  const request = useAuthRequest();
  const [pin, setPin] = useState('');
  const [switching, setSwitching] = useState(false);
  const switchConfirmed = useRef(false);
  useClearSecrets(useCallback(() => setPin(''), []));

  const submit = async (value: string) => {
    const reply = await request.run(() => (locked ? unlockWithPin(value) : loginWithPin(value)));
    setPin('');
    if (reply?.success) onSignedIn?.();
  };

  // Forgetting the account replaces this step, so it waits until the sheet has left the screen
  const onSwitchClosed = async () => {
    if (!switchConfirmed.current) return;
    switchConfirmed.current = false;
    await clearLocalAppData();
    onAccountForgotten();
  };

  const pinLocked = request.failure?.kind === 'pinLocked';
  const noAnswer = request.failure?.kind === 'unknown';
  const email = lastEmail ? maskEmail(lastEmail) : null;
  const biometric = locked?.biometric ?? null;
  const checking = biometric?.busy ?? false;
  const useBiometric = () => {
    setPin('');
    request.clearFailure();
    biometric?.onPress();
  };

  return (
    <>
      <AuthScreen title={locked ? 'TENCOINX is locked' : 'Welcome back'} busy={request.busy || checking} compact={height < SHORT_SCREEN} testID="login-pin">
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
            onPress={locked ? locked.onSwitchAccount : () => setSwitching(true)}
            disabled={request.busy || checking}
            testID="login-switch-account"
          />
        </View>
        {notice}
        {pinLocked ? (
          <>
            <FailureBanner message={request.failure?.message} />
            <Button label="Use password" onPress={onUsePassword} testID="login-use-password" />
            {biometric ? (
              <Button
                label={`Use ${biometric.capability.label}`}
                variant="secondary"
                onPress={useBiometric}
                loading={checking}
                testID="login-use-biometric"
              />
            ) : null}
          </>
        ) : (
          <>
            <PinPad
              title="Enter your PIN"
              value={pin}
              onChange={setPin}
              onComplete={(value) => void submit(value)}
              busy={request.busy || checking}
              busyLabel={checking ? 'Opening TENCOINX' : undefined}
              disabled={request.waitSeconds > 0}
              error={request.failure?.message ?? null}
              biometric={
                biometric
                  ? { label: biometric.capability.label, kind: biometric.capability.kind, onPress: useBiometric }
                  : undefined
              }
              testID="login-pin-pad"
            />
            <RequestStatus request={request} />
            {biometric && !checking && (noAnswer || biometric.missed) ? (
              <Text color="textSecondary" align="center" accessibilityLiveRegion="polite">
                {noAnswer
                  ? `Your PIN needs a connection. ${biometric.capability.label} works without one.`
                  : `${biometric.capability.label} didn't finish. Enter your PIN instead.`}
              </Text>
            ) : null}
            <Button
              label="Use password instead"
              variant="text"
              onPress={onUsePassword}
              style={styles.center}
              disabled={request.busy || checking}
              testID="login-use-password"
            />
          </>
        )}
        {locked ? null : <SignUpLink disabled={request.busy} />}
      </AuthScreen>
      {locked ? null : (
        <ConfirmSheet
          visible={switching}
          onClose={() => setSwitching(false)}
          onClosed={() => void onSwitchClosed()}
          title={SWITCH_ACCOUNT_TITLE}
          body={switchAccountBody(email ?? 'this account')}
          confirmLabel="Use another account"
          onConfirm={() => {
            switchConfirmed.current = true;
            setSwitching(false);
          }}
          testID="login-switch"
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  account: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minHeight: layout.touchTarget, marginTop: -spacing.md },
  email: { flexShrink: 1 },
  center: { alignSelf: 'center' },
});
