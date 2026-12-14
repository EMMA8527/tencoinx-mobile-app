import React, { useCallback, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Clock } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { CodeStep } from '@/components/auth/login/CodeStep';
import { PasswordStep, userIdOf } from '@/components/auth/login/PasswordStep';
import { PinStep } from '@/components/auth/login/PinStep';
import { normalizeEmail } from '@/components/auth/login/authText';
import { useClearSecrets } from '@/components/auth/login/useClearSecrets';
import { NoticeCard } from '@/components/ui/NoticeCard';

type Step =
  | { name: 'pin' }
  | { name: 'password'; passwordNeededAgain?: boolean }
  | { name: 'code'; userId: string };

/** Log in: PIN or biometrics for a returning customer, else email and password followed by an emailed code. */
export default function LoginScreen() {
  const { hasLoggedInBefore, login } = useAuth();
  const router = useRouter();
  const { reason } = useLocalSearchParams<{ reason?: string }>();
  // Null until the customer moves: the first step follows what the phone remembers, which loads after the first render
  const [chosen, setChosen] = useState<Step | null>(null);
  const [email, setEmail] = useState('');
  // Held only to ask for another code (the server takes the password each time). Never in state, storage or a route
  const passwordForResend = useRef<string | null>(null);
  useClearSecrets(
    useCallback(() => {
      passwordForResend.current = null;
    }, []),
  );

  const step: Step = chosen ?? { name: hasLoggedInBefore ? 'pin' : 'password' };

  const goHome = useCallback(() => router.replace('/(tabs)'), [router]);
  const backToPassword = useCallback(() => {
    passwordForResend.current = null;
    setChosen({ name: 'password' });
  }, []);

  const resendCode = async () => {
    const password = passwordForResend.current;
    if (password === null) return { success: false };
    const reply = await login(normalizeEmail(email), password);
    const userId = reply.success ? userIdOf(reply.data) : null;
    if (userId === null) {
      passwordForResend.current = null;
      return { success: false, message: reply.message };
    }
    setChosen({ name: 'code', userId });
    return { success: true };
  };

  const notice =
    reason === 'session-expired' ? (
      <NoticeCard icon={Clock} title="Your session ended" body="You were logged out to keep your money safe. Log in to carry on." />
    ) : null;

  switch (step.name) {
    case 'pin':
      return (
        <PinStep
          notice={notice}
          onSignedIn={goHome}
          onUsePassword={() => setChosen({ name: 'password' })}
          onAccountForgotten={() => setChosen({ name: 'password' })}
        />
      );
    case 'password':
      return (
        <PasswordStep
          notice={notice}
          email={email}
          onEmailChange={setEmail}
          passwordNeededAgain={step.passwordNeededAgain ?? false}
          onUsePin={hasLoggedInBefore ? () => setChosen({ name: 'pin' }) : undefined}
          onCodeSent={({ userId, password }) => {
            // The answer can arrive after the app went to the background; nothing is held then
            passwordForResend.current = AppState.currentState === 'background' ? null : password;
            setChosen({ name: 'code', userId });
          }}
        />
      );
    case 'code':
      return (
        <CodeStep
          email={email.trim()}
          userId={step.userId}
          resendCode={resendCode}
          canResend={() => passwordForResend.current !== null}
          onPasswordNeeded={() => setChosen({ name: 'password', passwordNeededAgain: true })}
          onBack={backToPassword}
          onSignedIn={goHome}
        />
      );
  }
}
