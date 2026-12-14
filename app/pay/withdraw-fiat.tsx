import React, { useCallback, useState } from 'react';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { BlockedState, type Blocked } from '@/components/pay/methods/BlockedState';
import { useIdentityGate, usePayoutCountry } from '@/components/pay/methods/usePayout';
import { useLeave, useStepBack } from '@/components/pay/methods/useStepBack';
import { useWithdrawal } from '@/components/pay/withdraw/useWithdrawal';
import { WithdrawForm } from '@/components/pay/withdraw/WithdrawForm';
import { WithdrawResult } from '@/components/pay/withdraw/WithdrawResult';
import { WithdrawReviewStep } from '@/components/pay/withdraw/WithdrawReviewStep';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { usePayApi } from '@/contexts/app/PayApiContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { formatFiatAmount } from '@/utils/portfolio';

type Step = 'form' | 'review' | 'confirm_again' | 'result';

/** Why nobody, or not this customer, can withdraw now. Null when they can. */
function useBlocked(): Blocked | null {
  const { getRestriction } = useFeatureAccess();
  const { lockedFunds } = useTheme();
  const gate = useIdentityGate();
  const restriction = getRestriction('fiatWithdrawalsEnabled');
  if (restriction) {
    const title = restriction.scope === 'account' ? 'Withdrawals are restricted' : undefined;
    return { reason: 'paused', title, body: restriction.message };
  }
  if (lockedFunds) return { reason: 'locked' };
  return gate ? { reason: gate } : null;
}

/** Money from the wallet to a saved bank or mobile money account: amount, review, PIN, outcome. */
export default function WithdrawFiatScreen() {
  const params = useLocalSearchParams<{ code?: string; symbol?: string }>();
  const router = useRouter();
  const leave = useLeave();
  const { payData } = usePayApi();
  const { rules, currencyCode } = usePayoutCountry();
  const blocked = useBlocked();
  const withdrawal = useWithdrawal();
  const { review, outcome, editAgain } = withdrawal;
  const [step, setStep] = useState<Step>('form');

  // The wallet's own currency. The caller's params only stand in until the overview has loaded.
  const code = currencyCode ?? params.code ?? '';
  const symbol = payData?.wallet?.symbol ?? params.symbol ?? '';
  const money = useCallback((amount: string) => formatFiatAmount(amount, symbol) ?? amount, [symbol]);

  const toForm = useCallback(() => {
    editAgain();
    setStep('form');
  }, [editAgain]);

  const shown: Step = review === null ? 'form' : step === 'form' ? 'review' : step;
  const confirming = shown === 'review' || shown === 'confirm_again';
  // Stopping a second confirmation goes back to its outcome, which is still unknown
  const toResult = useCallback(() => setStep('result'), []);
  const stepBack = shown === 'confirm_again' ? toResult : toForm;
  useStepBack(confirming ? stepBack : shown === 'result' ? leave : null);

  if (shown === 'result' && review && outcome) {
    return (
      <>
        <Stack.Screen options={{ gestureEnabled: false }} />
        <WithdrawResult
          outcome={outcome}
          review={review}
          money={money}
          onViewTransactions={() => router.replace('/transaction/transactions?category=fiat')}
          onDone={leave}
          onConfirmAgain={() => setStep('confirm_again')}
          onEdit={toForm}
        />
      </>
    );
  }

  if (confirming && review) {
    return (
      <>
        <Stack.Screen options={{ gestureEnabled: false }} />
        <WithdrawReviewStep
          key={shown}
          review={review}
          money={money}
          startWithPin={shown === 'confirm_again'}
          onBack={stepBack}
          onSubmit={withdrawal.submit}
          onSettled={toResult}
        />
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ gestureEnabled: true }} />
      {blocked ? (
        <Screen header={<ScreenBar title="Withdraw" onBack={leave} />}>
          <BlockedState blocked={blocked} />
        </Screen>
      ) : (
        <WithdrawForm
          withdrawal={withdrawal}
          rules={rules}
          currencySymbol={symbol}
          currencyCode={code}
          money={money}
          onBack={leave}
        />
      )}
    </>
  );
}
