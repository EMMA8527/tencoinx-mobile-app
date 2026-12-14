import { useEffect, useMemo, useRef, useState } from 'react';
import uuid from 'react-native-uuid';
import { useQueryClient } from '@tanstack/react-query';
import { requestErrorText, requestOutcome } from '@/components/ui/requestError';
import { finalizeAmount } from '@/components/ui/amountText';
import { OVERVIEW_QUERY_KEY } from '@/contexts/ApiContext';
import { usePayApi } from '@/contexts/app/PayApiContext';
import { ApiError } from '@/services/apiError';
import { useRemoteConfig } from '@/contexts/RemoteConfigContext';
import type { PlatformStatus } from '@/types/platform';
import { newlyAdded, type PayoutAccount } from '../methods/payoutAccount';
import { usePayoutAccounts, usePayoutCountry } from '../methods/usePayout';
import {
  attemptFor,
  isPinRefusal,
  refusalSettles,
  type WithdrawAttempt,
} from './withdrawAttempt';
import {
  amountProblem,
  largestWithdrawal,
  quoteWithdrawal,
  type AmountProblem,
  type WithdrawLimits,
  type WithdrawQuote,
} from './withdrawMath';

const FALLBACK_REFUSAL = 'This withdrawal was not accepted. Check the details and try again.';

/** What the customer approves. Frozen when they continue, so nothing changes under the PIN pad. */
export interface WithdrawReview {
  account: PayoutAccount;
  quote: WithdrawQuote;
  feePercent: number;
}

export type WithdrawOutcome =
  | { kind: 'sent' }
  /** No clear answer: it may or may not exist. `note` is what the server said about a later try. */
  | { kind: 'checking'; note?: string }
  | { kind: 'refused'; message: string };

/** The context fills in a 0% fee and no maximum until the settings load. That 0 is not a fee anyone set. */
function loadedFeePercent(status: PlatformStatus): number | null {
  return Number.isFinite(status.fiatWithdrawMax) ? status.fiatWithdrawFeePercent : null;
}

/** Everything behind the withdraw screen: the form, its live figures, and the one request that moves money. */
export function useWithdrawal() {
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
  const [outcome, setOutcome] = useState<WithdrawOutcome | null>(null);
  const attempt = useRef<WithdrawAttempt | null>(null);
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
      setOutcome(null);
      setReview({ account, quote: confirmed, feePercent: percent });
    } finally {
      preparingRef.current = false;
      setPreparing(false);
    }
  };

  /**
   * Sends the withdrawal. Resolves once there is something to tell the customer (`outcome`); rejects for the PIN sheet
   * to handle: a PIN refusal stays on the pad, an unknown outcome closes it.
   */
  const submit = async (pin: string): Promise<void> => {
    if (!review) return;
    const { quote: approved, account: target } = review;
    const current = attemptFor(attempt.current, approved.amount, target.id, () => String(uuid.v4()));
    attempt.current = current;
    try {
      await payWithdraw({ idempotencyKey: current.key, amount: approved.amount, payoutAccountId: target.id, pin });
      attempt.current = null;
      setOutcome({ kind: 'sent' });
    } catch (error) {
      if (requestOutcome(error) === 'unknown') {
        attempt.current = { ...current, unanswered: true };
        setOutcome({ kind: 'checking' });
        void queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEY });
        void queryClient.invalidateQueries({ queryKey: ['api', 'pay-transactions'] });
        throw error;
      }
      const message = requestErrorText(error, FALLBACK_REFUSAL);
      if (isPinRefusal(message, error instanceof ApiError ? error.status : undefined)) throw error;
      if (refusalSettles(current, message)) {
        attempt.current = null;
        setOutcome({ kind: 'refused', message });
      } else {
        setOutcome({ kind: 'checking', note: message });
      }
    }
  };

  const editAgain = () => {
    setReview(null);
    setOutcome(null);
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
    outcome,
    submit,
    editAgain,
  };
}

export type Withdrawal = ReturnType<typeof useWithdrawal>;
