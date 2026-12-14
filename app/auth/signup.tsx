import React, { useCallback, useEffect } from 'react';
import { BackHandler } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { SignupFormStep } from '@/components/auth/signup/SignupFormStep';
import { SignupPinStep } from '@/components/auth/signup/SignupPinStep';
import { SignupWaiting } from '@/components/auth/signup/SignupWaiting';
import { useSignup } from '@/components/auth/signup/useSignup';
import { ResultState } from '@/components/ui/ResultState';
import { useApi } from '@/contexts/ApiContext';

/** Invite links carry the code as `?ref=`. Anything that is not shaped like one is ignored. */
const INVITATION_CODE = /^[A-Za-z0-9_-]{3,32}$/;

export default function SignupScreen() {
  const router = useRouter();
  const { ref } = useLocalSearchParams<{ ref?: string }>();
  // The public list of open countries. GET /kyc/countries has the same ones but needs a session and has no id or dial code
  const { fiatCurrencies, fiatCurrenciesLoading, fiatCurrenciesError, refetchFiatCurrencies } = useApi();
  const signup = useSignup(fiatCurrencies, typeof ref === 'string' && INVITATION_CODE.test(ref) ? ref : '');
  const { step, busy, backToForm } = signup;

  const goBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/auth/onboarding');
  }, [router]);
  // Returns to the log-in screen under this one when there is one, instead of stacking another
  const goToLogin = useCallback(() => router.dismissTo('/auth/login'), [router]);

  // Android's back button: a step back inside the flow, nothing while the request runs, log in once the account exists
  useEffect(() => {
    if (step === 'form' && !busy) return undefined;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step === 'done') goToLogin();
      else if (!busy) backToForm();
      return true;
    });
    return () => subscription.remove();
  }, [step, busy, backToForm, goToLogin]);

  if (step === 'done') {
    return (
      <>
        <Stack.Screen options={{ gestureEnabled: false }} />
        <ResultState
          status="success"
          title="Account created"
          body="Log in with your email and password. We will email you a code to confirm it is you."
          primary={{ label: 'Log in', onPress: goToLogin }}
          testID="signup-done"
        />
      </>
    );
  }

  if (!signup.country) {
    const state = fiatCurrenciesLoading ? 'loading' : fiatCurrenciesError ? 'error' : 'closed';
    return (
      <SignupWaiting state={state} onBack={goBack} onRetry={() => void refetchFiatCurrencies()} onLogin={goToLogin} />
    );
  }

  return (
    <>
      <Stack.Screen options={{ gestureEnabled: step === 'form' && !busy }} />
      {step === 'pin' ? (
        <SignupPinStep busy={busy} onBack={backToForm} onConfirmed={signup.confirmPin} />
      ) : (
        <SignupFormStep
          signup={signup}
          country={signup.country}
          countries={fiatCurrencies}
          onBack={goBack}
          onLogin={goToLogin}
        />
      )}
    </>
  );
}
