import React, { useCallback, useState } from 'react';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { AttemptNotices } from '@/components/attempts/AttemptNotices';
import { AttemptsPending } from '@/components/attempts/AttemptsPending';
import { BlockedState, type Blocked } from '@/components/pay/methods/BlockedState';
import { useIdentityGate, usePayoutCountry } from '@/components/pay/methods/usePayout';
import { useLeave, useStepBack } from '@/components/pay/methods/useStepBack';
import { useOpenWithdrawals, useWithdrawal, type WithdrawOutcome } from '@/components/pay/withdraw/useWithdrawal';
import { WithdrawChecking } from '@/components/pay/withdraw/WithdrawChecking';
import { WithdrawForm } from '@/components/pay/withdraw/WithdrawForm';
import { WithdrawResult } from '@/components/pay/withdraw/WithdrawResult';
import { WithdrawReviewStep } from '@/components/pay/withdraw/WithdrawReviewStep';
import type { WithdrawAttempt } from '@/components/pay/withdraw/withdrawAttempt';
import { withdrawLine } from '@/components/pay/withdraw/withdrawText';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { usePayApi } from '@/contexts/app/PayApiContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { formatFiatAmount } from '@/utils/portfolio';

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
  const leave = useLeave();
  const { slot, attempts } = useOpenWithdrawals();
  const { status, open, retry } = attempts;

  // Until this phone's record is read, a withdrawal from before may still be unanswered
  if (slot === null || status !== 'ready') {
    return (
      <AttemptsPending
        status={status === 'unreadable' ? 'unreadable' : 'loading'}
        title="Withdraw"
        noun="withdrawal"
        onRetry={retry}
        onBack={leave}
      />
    );
  }
  return <WithdrawSteps key={slot} slot={slot} open={open} leave={leave} />;
}

interface WithdrawStepsProps {
  slot: string;
  /** The withdrawals of this customer that have no answer. */
  open: readonly WithdrawAttempt[];
  leave: () => void;
}

function WithdrawSteps({ slot, open, leave }: WithdrawStepsProps) {
  const params = useLocalSearchParams<{ code?: string; symbol?: string }>();
  const router = useRouter();
  const { payData } = usePayApi();
  const { rules, currencyCode } = usePayoutCountry();
  const blocked = useBlocked();

  // The wallet's own currency. The caller's params only stand in until the overview has loaded.
  const code = currencyCode ?? params.code ?? '';
  const symbol = payData?.wallet?.symbol ?? params.symbol ?? '';
  const money = useCallback((amount: string) => formatFiatAmount(amount, symbol) ?? amount, [symbol]);

  const withdrawal = useWithdrawal(slot, symbol);
  const { review, editAgain } = withdrawal;
  // One from an earlier visit is shown first, ahead of any reason not to withdraw
  const [outcome, setOutcome] = useState<WithdrawOutcome | null>(open[0] ? { kind: 'checking', details: open[0] } : null);
  /** Waits here until the PIN sheet has gone: iOS cannot change the screen under a sheet. */
  const [next, setNext] = useState<WithdrawOutcome | null>(null);

  const toForm = useCallback(() => {
    editAgain();
    setOutcome(null);
    setNext(null);
  }, [editAgain]);
  const showNext = () => {
    if (!next) return;
    setOutcome(next);
    setNext(null);
  };
  useStepBack(outcome ? leave : review ? toForm : null);

  const viewTransactions = () => router.replace('/transaction/transactions?category=fiat');

  if (outcome) {
    return (
      <>
        {/* One from an earlier visit must be as easy to leave as the form is; it stays on the phone */}
        <Stack.Screen options={{ gestureEnabled: outcome.kind === 'checking' }} />
        {outcome.kind === 'checking' ? (
          <WithdrawChecking
            attempt={outcome.details}
            note={outcome.note}
            feePercentNow={withdrawal.feePercent}
            onSubmit={async (pin) => setNext(await withdrawal.submit(pin, outcome.details))}
            onClosed={() => {
              // Ended or answered from elsewhere: there is nothing left to check
              if (!next && !open.some(({ key }) => key === outcome.details.key)) toForm();
              else showNext();
            }}
            onForgotPin={() => router.push('/profile/reset-pin')}
            onViewTransactions={viewTransactions}
            onStartAnother={toForm}
          />
        ) : (
          <WithdrawResult outcome={outcome} onViewTransactions={viewTransactions} onDone={leave} onEdit={toForm} />
        )}
      </>
    );
  }

  if (review) {
    return (
      <>
        <Stack.Screen options={{ gestureEnabled: false }} />
        <WithdrawReviewStep
          review={review}
          money={money}
          onBack={toForm}
          onSubmit={async (pin) => setNext(await withdrawal.submit(pin))}
          onSettled={showNext}
        />
      </>
    );
  }

  const notice = (
    <AttemptNotices
      open={open}
      noun="withdrawal"
      describe={withdrawLine}
      onCheck={(attempt) => setOutcome({ kind: 'checking', details: attempt })}
    />
  );
  return (
    <>
      <Stack.Screen options={{ gestureEnabled: true }} />
      {blocked ? (
        <Screen header={<ScreenBar title="Withdraw" onBack={leave} />}>
          {notice}
          <BlockedState blocked={blocked} />
        </Screen>
      ) : (
        <WithdrawForm
          withdrawal={withdrawal}
          rules={rules}
          currencySymbol={symbol}
          currencyCode={code}
          money={money}
          notice={notice}
          onBack={leave}
        />
      )}
    </>
  );
}
