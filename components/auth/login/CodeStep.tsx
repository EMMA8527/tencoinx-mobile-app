import React, { useCallback, useEffect, useState } from 'react';
import { BackHandler } from 'react-native';
import { useRouter } from 'expo-router';
import { Smartphone } from 'lucide-react-native';
import { useToast } from '@/hooks/useToast';
import { Button } from '@/components/ui/Button';
import { CodeInput } from '@/components/ui/CodeInput';
import { NoticeCard } from '@/components/ui/NoticeCard';
import { Text } from '@/components/ui/Text';
import { AuthScreen } from './AuthScreen';
import { maskEmail } from './authText';
import { RequestStatus } from './RequestNotes';
import { useAuthRequest, type AuthReply } from './useAuthRequest';
import { useClearSecrets } from './useClearSecrets';

export const CODE_LENGTH = 6;
/** The app's own pause between two codes; the server has its own limit on top. */
export const RESEND_PAUSE_MS = 60_000;

export interface CodeStepProps {
  email: string;
  /** "Log in", or "Sign in to support". */
  actionLabel: string;
  /** Checks the code. When it answers with a refusal that leads to another step, this step is replaced. */
  verify: (code: string) => Promise<AuthReply>;
  /** Asks for another code. The server has no resend endpoint: it takes the password again. */
  resendCode: () => Promise<AuthReply>;
  /** False once the password is gone (the app was in the background, or a resend failed); then it is asked for again. */
  canResend: () => boolean;
  onPasswordNeeded: () => void;
  onBack: () => void;
  onSignedIn?: () => void;
  /** This step opens the lock: nothing in it leads to another screen. */
  locked: boolean;
  /** The note on what a new phone changes. Not for a support-only sign-in, which changes nothing. */
  newPhoneNote: boolean;
}

/** The second step of a sign-in with a password: the six digits from the email. */
export function CodeStep({
  email,
  actionLabel,
  verify,
  resendCode,
  canResend,
  onPasswordNeeded,
  onBack,
  onSignedIn,
  locked,
  newPhoneNote,
}: CodeStepProps) {
  const router = useRouter();
  const toast = useToast();
  const check = useAuthRequest();
  const resend = useAuthRequest();
  const [code, setCode] = useState('');
  const [incomplete, setIncomplete] = useState(false);
  const [resendAt, setResendAt] = useState<number | null>(() => Date.now() + RESEND_PAUSE_MS);
  useClearSecrets(useCallback(() => setCode(''), []));

  const busy = check.busy || resend.busy;

  // Android's back button goes to the password step, like the arrow
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!busy) onBack();
      return true;
    });
    return () => subscription.remove();
  }, [busy, onBack]);

  const submit = async (value: string) => {
    if (value.length !== CODE_LENGTH) {
      setIncomplete(true);
      return;
    }
    resend.clearFailure();
    const reply = await check.run(() => verify(value));
    if (reply === null) return;
    setCode('');
    if (reply.success) onSignedIn?.();
    // Wrong, used or expired: a new code is offered at once
    else setResendAt(null);
  };

  const askForNewCode = async () => {
    if (!canResend()) {
      onPasswordNeeded();
      return;
    }
    check.clearFailure();
    setCode('');
    const reply = await resend.run(resendCode);
    if (!reply?.success) return;
    setResendAt(Date.now() + RESEND_PAUSE_MS);
    toast('New code sent. Only the newest code works.');
  };

  const waiting = check.waitSeconds > 0;
  const error = incomplete ? `Enter all ${CODE_LENGTH} digits.` : (check.failure ?? resend.failure)?.message;

  return (
    <AuthScreen
      title="Check your email"
      body={
        <>
          Enter the {CODE_LENGTH}-digit code we sent to <Text variant="bodyStrong">{locked ? maskEmail(email) : email}</Text>. If it is not in your
          inbox, look in spam.
        </>
      }
      onBack={onBack}
      busy={busy}
      testID="login-code"
    >
      <CodeInput
        label="Log-in code"
        length={CODE_LENGTH}
        value={code}
        onChange={(value) => {
          setIncomplete(false);
          check.clearFailure();
          resend.clearFailure();
          setCode(value);
        }}
        onComplete={(value) => void submit(value)}
        error={error}
        disabled={busy || waiting}
        autoFocus
        // A new code could not be checked during the wait, and it would replace the one already in the inbox
        resend={
          waiting || resend.waitSeconds > 0
            ? undefined
            : { availableAt: resendAt, sending: resend.busy, onResend: () => void askForNewCode() }
        }
        testID="login-code-input"
      />
      <RequestStatus request={{ slow: check.slow || resend.slow, waitSeconds: check.waitSeconds || resend.waitSeconds }} />
      <Button
        label={actionLabel}
        onPress={() => void submit(code)}
        loading={check.busy}
        disabled={waiting || resend.busy}
        testID="login-code-submit"
      />
      {locked || !newPhoneNote ? null : (
        <NoticeCard
          icon={Smartphone}
          title="Logging in on a new phone?"
          body="See what changes, including the wait before withdrawals."
          onPress={() => router.push('/device-switch')}
        />
      )}
    </AuthScreen>
  );
}
