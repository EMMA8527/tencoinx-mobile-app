import React, { useCallback, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { LockOpen } from 'lucide-react-native';
import { NoticeCard } from '@/components/ui/NoticeCard';
import { useAuth } from '@/contexts/AuthContext';
import { normalizeEmail } from './authText';
import { CodeStep } from './CodeStep';
import { PasswordStep } from './PasswordStep';
import { PinStep, type PinStepBiometric } from './PinStep';
import { RestrictedStep } from './RestrictedStep';
import { nextAfterRefusal, userIdOf, type SignInFor } from './signInRules';
import { SupportPasswordStep } from './SupportPasswordStep';
import { SwitchAccountStep } from './SwitchAccountStep';
import type { AuthReply } from './useAuthRequest';
import { useClearSecrets } from './useClearSecrets';

type Step =
  | { name: 'pin' }
  | { name: 'switch' }
  /** `accountOpen`: support was asked for and is not needed. */
  | { name: 'password'; passwordNeededAgain?: boolean; accountOpen?: boolean }
  /** The password was right and the account is restricted. */
  | { name: 'restricted' }
  | { name: 'supportPassword'; passwordNeededAgain?: boolean }
  | { name: 'code'; userId: string; for: SignInFor };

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
  /** Opens on the support-only sign-in. */
  startAt?: 'support';
  /** The full session has started. A support-only one is taken to its screens by the app's gate (app/_layout.tsx). */
  onSignedIn?: () => void;
  locked?: LockedAccount;
}

/**
 * PIN for a returning customer, else email and password followed by an emailed code. A restricted customer who shows the
 * right password is offered the same two steps for support alone (D-039).
 */
export function LoginSteps({ notice, startAt, onSignedIn, locked }: LoginStepsProps) {
  const { hasLoggedInBefore, login, askForSupport, verifyLogin, enterSupport } = useAuth();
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

  const usual: Step = { name: locked || hasLoggedInBefore ? 'pin' : 'password' };
  const step: Step = chosen ?? (startAt === 'support' ? { name: 'supportPassword' } : usual);
  const email = locked?.email ?? typedEmail;

  /** The answer can arrive after the app went to the background; nothing is held then. */
  const holdPassword = (password: string) => {
    passwordForResend.current = AppState.currentState === 'background' ? null : password;
  };
  const go = (next: Step) => {
    if (next.name !== 'code' && next.name !== 'restricted') passwordForResend.current = null;
    setChosen(next);
  };
  const passwordStep = (wanted: SignInFor, passwordNeededAgain = false): Step =>
    wanted === 'support' ? { name: 'supportPassword', passwordNeededAgain } : { name: 'password', passwordNeededAgain };

  /** Moves on when a refusal leads somewhere; otherwise the step shows its words. */
  const follow = (wanted: SignInFor, reply: AuthReply): AuthReply => {
    const next = reply.success ? null : nextAfterRefusal(wanted, reply.code);
    if (next === 'restricted') go({ name: 'restricted' });
    if (next === 'usual') go({ name: 'password', accountOpen: true });
    return reply;
  };

  /** Sends a code for the password that is held. Without one the customer types it again. */
  const sendCode = async (wanted: SignInFor): Promise<AuthReply> => {
    const password = passwordForResend.current;
    if (password === null) {
      go(passwordStep(wanted, true));
      return { success: true };
    }
    const ask = wanted === 'support' ? askForSupport : login;
    const reply = follow(wanted, await ask(normalizeEmail(email), password));
    const userId = reply.success ? userIdOf(reply.data) : null;
    if (userId === null) {
      // Kept on the restricted screen, where the button needs it
      if (nextAfterRefusal(wanted, reply.code) !== 'restricted' && step.name !== 'restricted') passwordForResend.current = null;
      return { success: false, message: reply.message, code: reply.code };
    }
    setChosen({ name: 'code', userId, for: wanted });
    return { success: true };
  };

  switch (step.name) {
    case 'pin':
      return (
        <PinStep
          notice={notice}
          onSignedIn={onSignedIn}
          onUsePassword={() => go({ name: 'password' })}
          onAccountForgotten={() => go({ name: 'password' })}
          locked={locked ? { biometric: locked.biometric, onSwitchAccount: () => go({ name: 'switch' }) } : undefined}
        />
      );
    case 'switch':
      return locked ? (
        <SwitchAccountStep email={locked.email} onConfirm={locked.onForgetAccount} onBack={() => go({ name: 'pin' })} />
      ) : null;
    case 'password':
      return (
        <PasswordStep
          notice={
            step.accountOpen ? <NoticeCard icon={LockOpen} title="Your account is open" body="Log in as usual to carry on." testID="login-account-open" /> : notice
          }
          email={email}
          onEmailChange={setTypedEmail}
          passwordNeededAgain={step.passwordNeededAgain ?? false}
          onUsePin={locked || hasLoggedInBefore ? () => go({ name: 'pin' }) : undefined}
          onCodeSent={({ userId, password }) => {
            holdPassword(password);
            setChosen({ name: 'code', userId, for: 'app' });
          }}
          onRestricted={(password) => {
            holdPassword(password);
            go({ name: 'restricted' });
          }}
          locked={locked ? { onForgotPassword: locked.onForgotPassword } : undefined}
        />
      );
    case 'restricted':
      return <RestrictedStep onContinue={() => sendCode('support')} onBack={() => go({ name: 'password' })} />;
    case 'supportPassword':
      return (
        <SupportPasswordStep
          email={email}
          onEmailChange={locked ? undefined : setTypedEmail}
          passwordNeededAgain={step.passwordNeededAgain ?? false}
          onSubmit={(password) => {
            holdPassword(password);
            return sendCode('support');
          }}
          onUsual={() => go(usual)}
        />
      );
    case 'code':
      return (
        <CodeStep
          email={email.trim()}
          actionLabel={step.for === 'support' ? 'Sign in to support' : 'Log in'}
          verify={async (code) => follow(step.for, await (step.for === 'support' ? enterSupport : verifyLogin)(step.userId, code))}
          resendCode={() => sendCode(step.for)}
          canResend={() => passwordForResend.current !== null}
          onPasswordNeeded={() => go(passwordStep(step.for, true))}
          onBack={() => go(passwordStep(step.for))}
          onSignedIn={step.for === 'app' ? onSignedIn : undefined}
          locked={locked !== undefined}
          newPhoneNote={step.for === 'app'}
        />
      );
  }
}
