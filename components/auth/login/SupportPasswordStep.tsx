import React, { useCallback, useRef, useState } from 'react';
import { Keyboard, StyleSheet, type TextInput } from 'react-native';
import { Lock, Mail } from 'lucide-react-native';
import { CONTACT_INFO } from '@/constants/contact-info';
import { Button } from '@/components/ui/Button';
import { InfoLine } from '@/components/ui/InfoLine';
import { TextField } from '@/components/ui/TextField';
import { AuthScreen } from './AuthScreen';
import { emailProblem, maskEmail } from './authText';
import { FailureBanner, RequestStatus } from './RequestNotes';
import { useAuthRequest, type AuthReply } from './useAuthRequest';
import { useClearSecrets } from './useClearSecrets';

export interface SupportPasswordStepProps {
  email: string;
  /** Missing on the lock, where the account is fixed. */
  onEmailChange?: (email: string) => void;
  /** Why the customer is here again: the code step needs the password once more. */
  passwordNeededAgain: boolean;
  /** Asks for the code of a support-only sign-in. */
  onSubmit: (password: string) => Promise<AuthReply>;
  /** Back to the usual log-in. */
  onUsual: () => void;
}

/**
 * Email and password for a support-only sign-in (D-039). It leaves the account this phone remembers as it is, so it
 * offers neither the PIN nor a password reset: a restricted account gets no reset code.
 */
export function SupportPasswordStep({ email, onEmailChange, passwordNeededAgain, onSubmit, onUsual }: SupportPasswordStepProps) {
  const request = useAuthRequest();
  const passwordRef = useRef<TextInput>(null);
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [errorSignal, setErrorSignal] = useState(0);
  useClearSecrets(useCallback(() => setPassword(''), []));

  const submit = async () => {
    const found = {
      email: onEmailChange ? emailProblem(email) : undefined,
      password: password.trim() === '' ? 'Enter your password.' : undefined,
    };
    setErrors(found);
    if (found.email || found.password) {
      setErrorSignal((count) => count + 1);
      return;
    }
    Keyboard.dismiss();
    const reply = await request.run(() => onSubmit(password));
    if (reply !== null) setPassword('');
  };

  return (
    <AuthScreen
      title="Sign in to support"
      body={
        onEmailChange
          ? 'For a restricted account: read our answers and write to us. Enter your password, then the code we email you.'
          : `Enter the password for ${maskEmail(email)}, then the code we email you.`
      }
      busy={request.busy}
      errorFocusSignal={errorSignal}
      testID="login-support"
    >
      <FailureBanner message={request.failure?.message} />
      {passwordNeededAgain && !request.failure ? (
        <InfoLine icon={Lock} text="We don't keep your password. Type it again to get a code." />
      ) : null}
      {onEmailChange ? (
        <TextField
          label="Email address"
          required
          icon={Mail}
          value={email}
          onChangeText={(text) => {
            onEmailChange(text);
            setErrors((current) => ({ ...current, email: undefined }));
          }}
          onBlur={() => {
            if (email.trim() !== '') setErrors((current) => ({ ...current, email: emailProblem(email) }));
          }}
          error={errors.email}
          placeholder="Enter your email address"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="username"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current?.focus()}
          testID="login-support-email"
        />
      ) : null}
      <TextField
        ref={passwordRef}
        label="Password"
        required
        icon={Lock}
        secure
        value={password}
        onChangeText={(text) => {
          setPassword(text);
          setErrors((current) => ({ ...current, password: undefined }));
        }}
        error={errors.password}
        placeholder="Enter your password"
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={() => void submit()}
        testID="login-support-password"
      />
      <InfoLine icon={Mail} text={`Forgot your password? Write to ${CONTACT_INFO.email}.`} />
      <RequestStatus request={request} />
      <Button
        label="Sign in to support"
        onPress={() => void submit()}
        loading={request.busy}
        disabled={request.waitSeconds > 0}
        testID="login-support-submit"
      />
      <Button label="Log in as usual" variant="text" onPress={onUsual} disabled={request.busy} style={styles.center} testID="login-support-usual" />
    </AuthScreen>
  );
}

const styles = StyleSheet.create({ center: { alignSelf: 'center' } });
