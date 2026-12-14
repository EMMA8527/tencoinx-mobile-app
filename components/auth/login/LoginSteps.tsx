import React, { useCallback, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { normalizeEmail } from './authText';
import { CodeStep } from './CodeStep';
import { PasswordStep, userIdOf } from './PasswordStep';
import { PinStep, type PinStepBiometric } from './PinStep';
import { SwitchAccountStep } from './SwitchAccountStep';
import { useClearSecrets } from './useClearSecrets';

type Step =
  | { name: 'pin' }
  | { name: 'switch' }
  | { name: 'password'; passwordNeededAgain?: boolean }
  | { name: 'code'; userId: string };

/**
 * What differs when the steps open the app's lock instead of a log-in screen: the account is fixed, biometrics can open
 * it, and nothing may navigate, because the screen behind has to stay where it is.
 */
export interface LockedAccount {
  email: string;
  biometric: PinStepBiometric | null;
  /** The customer confirmed that this phone should forget the account. */
  onForgetAccount: () => Promise<void>;
  /** Logs out and opens the password reset. */
  onForgotPassword: () => void;
}

export interface LoginStepsProps {
  notice?: React.ReactNode;
  /** The session has started. */
  onSignedIn?: () => void;
  locked?: LockedAccount;
}

/** PIN for a returning customer, else email and password followed by an emailed code. */
export function LoginSteps({ notice, onSignedIn, locked }: LoginStepsProps) {
  const { hasLoggedInBefore, login } = useAuth();
  // Null until the customer moves: the first step follows what the phone remembers, which loads after the first render
  const [chosen, setChosen] = useState<Step | null>(null);
  const [typedEmail, setTypedEmail] = useState('');
  // Held only to ask for another code (the server takes the password each time). Never in state, storage or a route
  const passwordForResend = useRef<string | null>(null);
  useClearSecrets(
    useCallback(() => {
      passwordForResend.current = null;
    }, []),
  );

  const step: Step = chosen ?? { name: locked || hasLoggedInBefore ? 'pin' : 'password' };
  const email = locked?.email ?? typedEmail;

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

  switch (step.name) {
    case 'pin':
      return (
        <PinStep
          notice={notice}
          onSignedIn={onSignedIn}
          onUsePassword={() => setChosen({ name: 'password' })}
          onAccountForgotten={() => setChosen({ name: 'password' })}
          locked={locked ? { biometric: locked.biometric, onSwitchAccount: () => setChosen({ name: 'switch' }) } : undefined}
        />
      );
    case 'switch':
      return locked ? (
        <SwitchAccountStep email={locked.email} onConfirm={locked.onForgetAccount} onBack={() => setChosen({ name: 'pin' })} />
      ) : null;
    case 'password':
      return (
        <PasswordStep
          notice={notice}
          email={email}
          onEmailChange={setTypedEmail}
          passwordNeededAgain={step.passwordNeededAgain ?? false}
          onUsePin={locked || hasLoggedInBefore ? () => setChosen({ name: 'pin' }) : undefined}
          onCodeSent={({ userId, password }) => {
            // The answer can arrive after the app went to the background; nothing is held then
            passwordForResend.current = AppState.currentState === 'background' ? null : password;
            setChosen({ name: 'code', userId });
          }}
          locked={locked ? { onForgotPassword: locked.onForgotPassword } : undefined}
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
          onSignedIn={onSignedIn}
          locked={locked !== undefined}
        />
      );
  }
}
