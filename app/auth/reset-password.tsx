import React, { useCallback, useRef, useState } from 'react';
import { Keyboard, StyleSheet, type TextInput } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Lock, Mail } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/useToast';
import {
  confirmPasswordProblem,
  emailProblem,
  newPasswordProblem,
  normalizeEmail,
  PASSWORD_RULE,
} from '@/components/auth/login/authText';
import { AuthScreen } from '@/components/auth/login/AuthScreen';
import { CODE_LENGTH, RESEND_PAUSE_MS } from '@/components/auth/login/CodeStep';
import { FailureBanner, RequestStatus } from '@/components/auth/login/RequestNotes';
import { useAuthRequest } from '@/components/auth/login/useAuthRequest';
import { useClearSecrets } from '@/components/auth/login/useClearSecrets';
import { Button } from '@/components/ui/Button';
import { CodeInput } from '@/components/ui/CodeInput';
import { InfoLine } from '@/components/ui/InfoLine';
import { ResultState } from '@/components/ui/ResultState';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';

interface FormErrors {
  email?: string;
  code?: string;
  password?: string;
  confirmation?: string;
}

const UNKNOWN_OUTCOME =
  "We couldn't confirm the change. Try logging in with your new password first. If that doesn't work, get a new code here.";

/** Sets a new password with the emailed code. The server checks the code and the password together, in one request. */
export default function ResetPasswordScreen() {
  const { resetPassword, forgotPassword } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const params = useLocalSearchParams<{ email?: string }>();
  const sentTo = typeof params.email === 'string' && !emailProblem(params.email) ? normalizeEmail(params.email) : null;

  const reset = useAuthRequest();
  const resend = useAuthRequest();
  const confirmationRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const [typedEmail, setTypedEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [errorSignal, setErrorSignal] = useState(0);
  const [cleared, setCleared] = useState(false);
  const [done, setDone] = useState(false);
  // Opened from "Send code", a code went out a moment ago; opened on its own, one can be asked for now
  const [resendAt, setResendAt] = useState<number | null>(() => (sentTo ? Date.now() + RESEND_PAUSE_MS : null));

  const clearSecrets = () => {
    if (password !== '' || confirmation !== '') setCleared(true);
    setCode('');
    setPassword('');
    setConfirmation('');
  };
  useClearSecrets(clearSecrets);

  const email = sentTo ?? normalizeEmail(typedEmail);
  const busy = reset.busy || resend.busy;
  const waiting = reset.waitSeconds > 0;

  const setError = useCallback((field: keyof FormErrors, message: string | undefined) => {
    setErrors((current) => ({ ...current, [field]: message }));
  }, []);

  const submit = async () => {
    const found: FormErrors = {
      email: emailProblem(email),
      code: code.length === CODE_LENGTH ? undefined : `Enter all ${CODE_LENGTH} digits of the code.`,
      password: newPasswordProblem(password),
      confirmation: confirmPasswordProblem(password, confirmation),
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) {
      setErrorSignal((count) => count + 1);
      return;
    }
    Keyboard.dismiss();
    resend.clearFailure();
    const reply = await reset.run(() =>
      resetPassword({ email, code, newPassword: password, confirmNewPassword: confirmation }),
    );
    if (reply === null) return;
    clearSecrets();
    if (reply.success) setDone(true);
    // Wrong, used or expired: a new code is offered at once
    else setResendAt(null);
  };

  const askForNewCode = async () => {
    const problem = emailProblem(email);
    setError('email', problem);
    if (problem) return;
    reset.clearFailure();
    setError('code', undefined);
    setCode('');
    const reply = await resend.run(() => forgotPassword(email));
    if (!reply?.success) return;
    setResendAt(Date.now() + RESEND_PAUSE_MS);
    toast('If the account exists, a new code is on its way.');
  };

  const goToLogin = () => router.dismissTo('/auth/login');

  if (done) {
    return (
      <ResultState
        status="success"
        title="Password changed"
        body="Every device was logged out. Log in with your new password."
        primary={{ label: 'Log in', onPress: goToLogin }}
        testID="reset-done"
      />
    );
  }

  const failure = reset.failure ?? resend.failure;
  // A refusal is about the code (the password was checked before sending); the rest belongs to the whole form
  const codeRefusal = reset.failure?.kind === 'refused' ? reset.failure.message : undefined;
  const banner = codeRefusal ? undefined : reset.failure?.kind === 'unknown' ? UNKNOWN_OUTCOME : failure?.message;
  const passwordHelper = cleared && password === '' ? 'Cleared to keep it safe. Type it again.' : PASSWORD_RULE;

  return (
    <AuthScreen
      title="Set a new password"
      body={
        sentTo ? (
          <>
            If an account uses <Text variant="bodyStrong">{sentTo}</Text>, we emailed it a {CODE_LENGTH}-digit code. Look
            in spam too.
          </>
        ) : (
          `Enter your email address and the ${CODE_LENGTH}-digit code we sent to it.`
        )
      }
      onBack={() => (router.canGoBack() ? router.back() : goToLogin())}
      busy={busy}
      errorFocusSignal={errorSignal}
      testID="reset-password"
    >
      <FailureBanner message={banner} />
      {sentTo ? null : (
        <TextField
          label="Email address"
          required
          icon={Mail}
          value={typedEmail}
          onChangeText={(text) => {
            setTypedEmail(text);
            setError('email', undefined);
          }}
          error={errors.email}
            placeholder="Enter your email address"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="username"
          testID="reset-email"
        />
      )}
      <CodeInput
        label="Reset code"
        length={CODE_LENGTH}
        value={code}
        onChange={(value) => {
          setError('code', undefined);
          reset.clearFailure();
          resend.clearFailure();
          setCode(value);
        }}
        onComplete={() => passwordRef.current?.focus()}
        error={errors.code ?? codeRefusal}
        disabled={busy || waiting}
        autoFocus={sentTo !== null}
        // A new code could not be checked during the wait, and it would replace the one already in the inbox
        resend={
          waiting || resend.waitSeconds > 0
            ? undefined
            : { availableAt: resendAt, sending: resend.busy, onResend: () => void askForNewCode() }
        }
        testID="reset-code"
      />
      <TextField
        ref={passwordRef}
        label="New password"
        required
        icon={Lock}
        secure
        value={password}
        onChangeText={(text) => {
          setPassword(text);
          setError('password', undefined);
        }}
        onBlur={() => {
          if (password !== '') setError('password', newPasswordProblem(password));
        }}
        helper={passwordHelper}
        error={errors.password}
        autoComplete="new-password"
        textContentType="newPassword"
        passwordRules="minlength: 8; maxlength: 72; required: lower; required: digit;"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => confirmationRef.current?.focus()}
        placeholder="Create a password"
        testID="reset-new-password"
      />
      <TextField
        ref={confirmationRef}
        label="Confirm new password"
        required
        icon={Lock}
        secure
        value={confirmation}
        onChangeText={(text) => {
          setConfirmation(text);
          setError('confirmation', undefined);
        }}
        onBlur={() => {
          if (confirmation !== '') setError('confirmation', confirmPasswordProblem(password, confirmation));
        }}
        error={errors.confirmation}
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={() => void submit()}
        placeholder="Confirm your password"
        testID="reset-confirm-password"
      />
      <InfoLine text="Changing your password logs you out on every device." />
      <RequestStatus
        request={{ slow: reset.slow || resend.slow, waitSeconds: reset.waitSeconds || resend.waitSeconds }}
      />
      <Button
        label="Change password"
        onPress={() => void submit()}
        loading={reset.busy}
        disabled={waiting || resend.busy}
        testID="reset-submit"
      />
      <Button label="Back to log in" variant="text" onPress={goToLogin} disabled={busy} style={styles.center} />
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  center: { alignSelf: 'center' },
});
