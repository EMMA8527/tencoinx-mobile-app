import React, { useState } from 'react';
import { Keyboard, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Mail } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { AuthScreen } from '@/components/auth/login/AuthScreen';
import { emailProblem, normalizeEmail } from '@/components/auth/login/authText';
import { FailureBanner, RequestStatus } from '@/components/auth/login/RequestNotes';
import { useAuthRequest } from '@/components/auth/login/useAuthRequest';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';

/** Asks for a password-reset code. The server answers the same for a known and an unknown email, and so does this. */
export default function ForgotPasswordScreen() {
  const { forgotPassword } = useAuth();
  const router = useRouter();
  const request = useAuthRequest();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [errorSignal, setErrorSignal] = useState(0);

  const goToLogin = () => router.dismissTo('/auth/login');

  const submit = async () => {
    const problem = emailProblem(email);
    setError(problem);
    if (problem) {
      setErrorSignal((count) => count + 1);
      return;
    }
    Keyboard.dismiss();
    const address = normalizeEmail(email);
    const reply = await request.run(() => forgotPassword(address));
    // Only the address travels in the route; the code and the password never do
    if (reply?.success) router.push({ pathname: '/auth/reset-password', params: { email: address } });
  };

  return (
    <AuthScreen
      title="Reset your password"
      body="Enter the email address of your account. We'll email you a code to set a new password."
      onBack={() => (router.canGoBack() ? router.back() : goToLogin())}
      busy={request.busy}
      errorFocusSignal={errorSignal}
      testID="forgot-password"
    >
      <FailureBanner message={request.failure?.message} />
      <TextField
        label="Email address"
        required
        icon={Mail}
        value={email}
        onChangeText={(text) => {
          setEmail(text);
          setError(undefined);
        }}
        onBlur={() => {
          if (email.trim() !== '') setError(emailProblem(email));
        }}
        error={error}
        placeholder="Enter your email address"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="username"
        returnKeyType="send"
        onSubmitEditing={() => void submit()}
        autoFocus
        testID="forgot-email"
      />
      <RequestStatus request={request} />
      <Button
        label="Send code"
        onPress={() => void submit()}
        loading={request.busy}
        disabled={request.waitSeconds > 0}
        testID="forgot-submit"
      />
      <Button label="Back to log in" variant="text" onPress={goToLogin} disabled={request.busy} style={styles.center} />
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  center: { alignSelf: 'center' },
});
