import { useEffect, useMemo, useRef, useState } from 'react';
import uuid from 'react-native-uuid';
import { useQueryClient } from '@tanstack/react-query';
import { createShelf, sendAttempt } from '@/components/attempts/attemptShelf';
import { useAttempts } from '@/components/attempts/useAttempts';
import { requestErrorText } from '@/components/ui/requestError';
import { finalizeAmount } from '@/components/ui/amountText';
import { OVERVIEW_QUERY_KEY } from '@/contexts/ApiContext';
import { useAuth } from '@/contexts/AuthContext';
import { usePayApi } from '@/contexts/app/PayApiContext';
import { ApiError } from '@/services/apiError';
import { useRemoteConfig } from '@/contexts/RemoteConfigContext';
import type { PlatformStatus } from '@/types/platform';
import secureStorage from '@/utils/secureStorage';
import { newlyAdded, type PayoutAccount } from '../methods/payoutAccount';
import { usePayoutAccounts, usePayoutCountry } from '../methods/usePayout';
import { isPinRefusal, isSameWithdrawal, parseWithdrawAttempt, type WithdrawAttempt, type WithdrawDetails } from './withdrawAttempt';
import {
  amountProblem,
  largestWithdrawal,
  quoteWithdrawal,
  type AmountProblem,
  type WithdrawLimits,
  type WithdrawQuote,
} from './withdrawMath';

const shelf = createShelf<WithdrawAttempt>(secureStorage, parseWithdrawAttempt);

const FALLBACK_REFUSAL = 'This withdrawal was not accepted. Check the details and try again.';

/** What the customer approves. Frozen when they continue, so nothing changes under the PIN pad. */
export interface WithdrawReview {
  account: PayoutAccount;
  quote: WithdrawQuote;
  feePercent: number;
}

/** `details` are kept here because a withdrawal from an earlier visit has no review behind it. */
export type WithdrawOutcome =
  /** `repeated`: after an earlier try that got no answer. */
  | { kind: 'sent'; details: WithdrawDetails; repeated: boolean }
  /** No clear answer: it may or may not exist. `note` is what the server said about a later try. */
  | { kind: 'checking'; details: WithdrawAttempt; note?: string }
  | { kind: 'refused'; details: WithdrawDetails; message: string };

/** The context fills in a 0% fee and no maximum until the settings load. That 0 is not a fee anyone set. */
function loadedFeePercent(status: PlatformStatus): number | null {
  return Number.isFinite(status.fiatWithdrawMax) ? status.fiatWithdrawFeePercent : null;
}

function newAttempt({ quote, account, feePercent }: WithdrawReview, currencySymbol: string): WithdrawAttempt {
  const { amount, fee, total } = quote;
  const { id: accountId, providerName, maskedNumber } = account;
  const accountLabel = `${providerName} ${maskedNumber}`;
  return { key: String(uuid.v4()), sentAt: 0, amount, fee, total, feePercent, accountId, accountLabel, currencySymbol };
}

/** The customer's withdrawals without an answer, read from this phone. */
export function useOpenWithdrawals() {
  const { user, userProfile } = useAuth();
  const userId = user?.id ?? userProfile?.id ?? null;
  const slot = userId === null ? null : `tcx_open_withdrawals_${userId}`;
  return { slot, attempts: useAttempts(shelf, slot) };
}

/** Everything behind the withdraw screen: the form, its live figures, and the one request that moves money. */
export function useWithdrawal(slot: string, currencySymbol: string) {
  const { payData, payWithdraw } = usePayApi();
  const { platformStatus, refetchPlatformStatus } = useRemoteConfig();
  const { rules } = usePayoutCountry();
  const saved = usePayoutAccounts();
  const queryClient = useQueryClient();

  const [amount, setAmount] = useState('');
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [prepareError, setPrepareError] = useState<string | null>(null);
  const [review, setReview] = useState<WithdrawReview | null>(null);
  const preparingRef = useRef(false);

  const { accounts } = saved;
  // The only account is the obvious one; with several the customer says which
  const only = accounts?.length === 1 ? accounts[0] : undefined;
  const account = accounts?.find(({ id }) => id === chosenId) ?? only ?? null;

  // Coming back from "Add account": the new one is what they want to use
  const beforeAdding = useRef<ReadonlySet<string> | null>(null);
  const rememberAccounts = () => {
    beforeAdding.current = accounts ? new Set(accounts.map(({ id }) => id)) : null;
  };
  useEffect(() => {
    if (!beforeAdding.current || !accounts) return;
    const added = newlyAdded(beforeAdding.current, accounts);
    if (!added) return;
    beforeAdding.current = null;
    setChosenId(added.id);
  }, [accounts]);

  const balance = payData?.wallet?.availableBalance ?? null;
  const feePercent = loadedFeePercent(platformStatus);
  const wholeUnits = account?.kind === 'mobile_money';
  const limits: WithdrawLimits = useMemo(
    () => ({ min: rules?.minWithdraw ?? null, max: rules?.maxWithdraw ?? null }),
    [rules],
  );
  const quote = useMemo(() => quoteWithdrawal(finalizeAmount(amount), feePercent), [amount, feePercent]);
  const problem: AmountProblem | null = quote ? amountProblem(quote, balance, limits, wholeUnits) : null;
  const largest = balance === null ? null : largestWithdrawal(balance, feePercent, limits.max, wholeUnits);

  const changeAmount = (next: string) => {
    setAmount(next);
    setPrepareError(null);
  };

  /** Reads the fee again before showing the figures to approve: the cached settings can be six hours old. */
  const prepare = async () => {
    if (preparingRef.current || !account) return;
    preparingRef.current = true;
    setPreparing(true);
    setPrepareError(null);
    try {
      const fresh = await refetchPlatformStatus();
      const percent = fresh.data && !fresh.isError ? fresh.data.fiatWithdrawFeePercent : null;
      const confirmed = quoteWithdrawal(finalizeAmount(amount), percent);
      if (percent === null || !confirmed) {
        setPrepareError("We couldn't check the fee. Check your connection, then try again.");
        return;
      }
      // With a changed fee the form now shows the new figures, and why they do not fit
      if (amountProblem(confirmed, balance, limits, wholeUnits)) return;
      setReview({ account, quote: confirmed, feePercent: percent });
    } finally {
      preparingRef.current = false;
      setPreparing(false);
    }
  };

  /**
   * Sends what was reviewed, or `repeat`, an open withdrawal, again. Resolves with what to tell the customer; rejects
   * for the PIN sheet to show: a PIN refusal, or a withdrawal this phone could not store.
   */
  const submit = async (pin: string, repeat?: WithdrawAttempt): Promise<WithdrawOutcome> => {
    const fresh = repeat ?? (review ? newAttempt(review, currencySymbol) : null);
    if (!fresh) throw new Error('Go back and check the withdrawal first.');
    const result = await sendAttempt({
      shelf,
      slot,
      noun: 'withdrawal',
      fresh,
      same: isSameWithdrawal,
      repeatOf: repeat?.key,
      now: Date.now,
      // From the attempt, never from the form: the server refuses a key whose details changed
      send: ({ key, amount: approved, accountId }) =>
        payWithdraw({ idempotencyKey: key, amount: approved, payoutAccountId: accountId, pin }),
    });
    switch (result.kind) {
      case 'accepted':
        return { kind: 'sent', details: fresh, repeated: result.repeated };
      case 'unknown':
        void queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEY });
        void queryClient.invalidateQueries({ queryKey: ['api', 'pay-transactions'] });
        return { kind: 'checking', details: result.attempt };
      case 'refused': {
        const { error, attempt, settled } = result;
        const message = requestErrorText(error, FALLBACK_REFUSAL);
        if (isPinRefusal(message, error instanceof ApiError ? error.status : undefined)) throw error;
        return settled ? { kind: 'refused', details: attempt, message } : { kind: 'checking', details: attempt, note: message };
      }
    }
  };

  const editAgain = () => {
    setReview(null);
  };

  return {
    saved,
    accounts,
    account,
    chooseAccount: (next: PayoutAccount) => setChosenId(next.id),
    rememberAccounts,
    amount,
    changeAmount,
    balance,
    limits,
    feePercent,
    wholeUnits,
    quote,
    problem,
    largest,
    preparing,
    prepareError,
    prepare,
    review,
    submit,
    editAgain,
  };
}

export type Withdrawal = ReturnType<typeof useWithdrawal>;
