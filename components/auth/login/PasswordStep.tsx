import React, { useCallback, useRef, useState } from 'react';
import { Keyboard, StyleSheet, View, type TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { Lock, Mail } from 'lucide-react-native';
import { spacing } from '@/constants/layout';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/Button';
import { InfoLine } from '@/components/ui/InfoLine';
import { TextField } from '@/components/ui/TextField';
import { AuthScreen } from './AuthScreen';
import { emailProblem, maskEmail, normalizeEmail } from './authText';
import { FailureBanner, RequestStatus } from './RequestNotes';
import { SignUpLink } from './SignUpLink';
import { useAuthRequest } from './useAuthRequest';
import { useClearSecrets } from './useClearSecrets';
import { readLastEmail } from './useLastEmail';

export interface PasswordStepProps {
  email: string;
  onEmailChange: (email: string) => void;
  notice?: React.ReactNode;
  /** Why the customer is back here: the code step needs the password again. */
  passwordNeededAgain: boolean;
  /** Only on a phone that remembers an account. */
  onUsePin?: () => void;
  /** The password was right and a code is on its way. */
  onCodeSent: (sent: { userId: string; password: string }) => void;
  /** Set when this step opens the lock: `email` is fixed, and leaving for the password reset logs out first. */
  locked?: { onForgotPassword: () => void };
}

/** `login` answers with untyped data; a reply without a user id cannot be continued. */
export function userIdOf(data: unknown): string | null {
  if (typeof data !== 'object' || data === null || !('userId' in data)) return null;
  return typeof data.userId === 'string' && data.userId !== '' ? data.userId : null;
}

export function PasswordStep({
  email,
  onEmailChange,
  notice,
  passwordNeededAgain,
  onUsePin,
  onCodeSent,
  locked,
}: PasswordStepProps) {
  const { login, clearLocalAppData } = useAuth();
  const router = useRouter();
  const request = useAuthRequest();
  const passwordRef = useRef<TextInput>(null);
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [errorSignal, setErrorSignal] = useState(0);
  useClearSecrets(useCallback(() => setPassword(''), []));

  const submit = async () => {
    const found = {
      email: emailProblem(email),
      password: password.trim() === '' ? 'Enter your password.' : undefined,
    };
    setErrors(found);
    if (found.email || found.password) {
      setErrorSignal((count) => count + 1);
      return;
    }
    Keyboard.dismiss();
    const reply = await request.run(async () => {
      const answer = await login(normalizeEmail(email), password);
      if (!answer.success) return answer;
      const userId = userIdOf(answer.data);
      if (userId === null) return { success: false };
      // Another account logged in on this phone before: forget it now, so its PIN screen and data never mix with this one
      const lastEmail = await readLastEmail();
      if (lastEmail !== null && normalizeEmail(lastEmail) !== normalizeEmail(email)) await clearLocalAppData();
      return { success: true, data: userId };
    });
    if (reply === null) return;
    setPassword('');
    if (reply.success && typeof reply.data === 'string') onCodeSent({ userId: reply.data, password });
  };

  return (
    <AuthScreen
      title={locked ? 'Use your password' : 'Log in'}
      body={
        locked
          ? `Enter the password for ${maskEmail(email)}, then the code we email you.`
          : 'Enter your password, then the code we email you.'
      }
      busy={request.busy}
      errorFocusSignal={errorSignal}
      testID="login-password"
    >
      {notice}
      <FailureBanner message={request.failure?.message} />
      {passwordNeededAgain && !request.failure ? (
        <InfoLine icon={Lock} text="We don't keep your password. Type it again to get a new code." />
      ) : null}
      {locked ? null : (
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
          testID="login-email"
        />
      )}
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
        testID="login-password-field"
      />
      <View style={styles.links}>
        {onUsePin ? (
          <Button label="Use PIN instead" variant="text" onPress={onUsePin} disabled={request.busy} testID="login-use-pin" />
        ) : null}
        <Button
          label="Forgot password?"
          variant="text"
          onPress={locked ? locked.onForgotPassword : () => router.push('/auth/forgot-password')}
          style={styles.forgot}
          disabled={request.busy}
          testID="login-forgot"
        />
      </View>
      <RequestStatus request={request} />
      <Button
        label="Log in"
        onPress={() => void submit()}
        loading={request.busy}
        disabled={request.waitSeconds > 0}
        testID="login-submit"
      />
      {locked ? null : <SignUpLink disabled={request.busy} />}
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  // The text buttons carry 8 pt of padding; pulling them out lines their labels up with the fields
  links: { flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: -spacing.sm, marginVertical: -spacing.xs },
  forgot: { marginLeft: 'auto' },
});
