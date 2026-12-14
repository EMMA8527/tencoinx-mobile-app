import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import uuid from 'react-native-uuid';
import { useOffline } from '@/hooks/useOffline';
import { spacing } from '@/constants/layout';
import { AmountField } from '@/components/ui/AmountField';
import { compareAmounts, finalizeAmount } from '@/components/ui/amountText';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { DetailRows } from '@/components/ui/DetailRows';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { PinSheet } from '@/components/ui/PinSheet';
import { requestErrorText } from '@/components/ui/requestError';
import { Text } from '@/components/ui/Text';
import type { Money, ReferralSummary, WithdrawalQuote, WithdrawalReceipt } from './api';
import { currencyMark, currencyName, formatMoney } from './money';
import { useReferralApi } from './ReferralApiContext';
import { useRefreshReferral, useWithdrawalQuote } from './useReferralData';
import { amountProblem } from './withdrawal';

/** How the flow ended, for the screen to show: the receipt, or "we could not tell". */
export type WithdrawOutcome =
  | { readonly kind: 'receipt'; readonly receipt: WithdrawalReceipt }
  | { readonly kind: 'unknown'; readonly amount: Money };

export interface WithdrawFlowProps {
  summary: ReferralSummary;
  /** True from the tap on Withdraw until the flow has handed back an outcome or was cancelled. */
  open: boolean;
  onCancel: () => void;
  /** Runs after the last sheet has left the screen. */
  onOutcome: (outcome: WithdrawOutcome) => void;
}

/** Amount sheet, then PIN sheet. `to-*` are the moments between them: iOS cannot show a second sheet before the first has left. */
type Step = 'idle' | 'amount' | 'to-pin' | 'pin' | 'to-amount' | 'done';

const QUOTE_DELAY_MS = 450;

/** The value after it has stopped changing for `delay` ms, so a quote is not asked for on every keystroke. */
function useSettled(value: string, delay: number): string {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
}

/**
 * The withdrawal: an amount (with the server's minimum, the balance and Max), the fee and what arrives from the
 * server, then the PIN. One idempotency key goes with every try at the same amount, so a double tap or a retry after
 * a timeout cannot pay twice. A reply that never came is treated as "being checked", never as failed.
 */
export function WithdrawFlow({ summary, open, onCancel, onOutcome }: WithdrawFlowProps) {
  const api = useReferralApi();
  const refresh = useRefreshReferral();
  const [step, setStep] = useState<Step>('idle');
  const [typed, setTyped] = useState('');
  const outcome = useRef<WithdrawOutcome | null>(null);
  // The key belongs to the amount it was made for; a different amount is a different request
  const attempt = useRef<{ readonly amount: string; readonly key: string } | null>(null);

  const currency = summary.available.currency;
  const decimals = summary.amountDecimals;
  const amount = finalizeAmount(typed);
  const problem = amountProblem(
    amount,
    { minimum: summary.minimumWithdrawal.amount, available: summary.available.amount },
    compareAmounts,
  );
  const settledAmount = useSettled(amount, QUOTE_DELAY_MS);
  const asked: Money | null = problem === null && settledAmount === amount ? { amount, currency } : null;
  const quoteQuery = useWithdrawalQuote(asked);
  const quote: WithdrawalQuote | undefined = asked ? quoteQuery.data : undefined;
  const offline = useOffline(quoteQuery.error);

  useEffect(() => {
    if (open) {
      setStep('amount');
      setTyped('');
      outcome.current = null;
    } else {
      setStep('idle');
    }
  }, [open]);

  const submit = useCallback(
    async (pin: string): Promise<void> => {
      if (!quote || !attempt.current) throw new Error("That didn't go through. Try again.");
      const receipt = await api.withdraw({ amount: quote.amount, pin, idempotencyKey: attempt.current.key });
      // Paid: the key is spent, and the figures everywhere are out of date
      attempt.current = null;
      outcome.current = { kind: 'receipt', receipt };
      void refresh();
      setStep('done');
    },
    [api, quote, refresh],
  );

  const onUnknown = useCallback(() => {
    // The key stays: asking again for the same amount returns the first answer instead of paying twice
    outcome.current = { kind: 'unknown', amount: { amount, currency } };
    void refresh();
    setStep('done');
  }, [amount, currency, refresh]);

  const goToPin = useCallback(() => {
    if (!quote) return;
    if (attempt.current?.amount !== amount) attempt.current = { amount, key: String(uuid.v4()) };
    setStep('to-pin');
  }, [amount, quote]);

  const minimum = formatMoney(summary.minimumWithdrawal, decimals);
  const available = formatMoney(summary.available, decimals);
  const fieldError =
    typed === '' || problem === null || problem.kind === 'empty'
      ? undefined
      : problem.kind === 'below_minimum'
        ? `The minimum withdrawal is ${minimum}.`
        : `You can withdraw up to ${available}.`;
  const quoteFailed = asked !== null && quoteQuery.isError && !offline;
  const canContinue = quote !== undefined && !offline;

  return (
    <>
      <BottomSheet
        visible={step === 'amount'}
        onClose={onCancel}
        onClosed={() => setStep((current) => (current === 'to-pin' ? 'pin' : current))}
        title="Withdraw"
        footer={
          <Button
            label="Continue"
            onPress={goToPin}
            disabled={!canContinue}
            loading={asked !== null && quoteQuery.isFetching}
          />
        }
        testID="withdraw-amount"
      >
        <View style={styles.body}>
          <AmountField
            value={typed}
            onChangeValue={setTyped}
            maxDecimals={decimals}
            currencySymbol={currencyMark(currency)}
            label={`Amount to withdraw, in ${currencyName(currency)}`}
            balance={`Available ${available}`}
            onMax={() => setTyped(summary.available.amount)}
            maxAccessibilityLabel={`Withdraw everything available, ${available}`}
            detail={`Minimum withdrawal ${minimum}. Limits and fees may apply.`}
            error={fieldError}
            autoFocus
          />
          {offline ? (
            <ErrorBanner tone="offline" message="You're offline. Connect to see the fee and withdraw." />
          ) : null}
          {quoteFailed ? (
            <ErrorBanner
              message={requestErrorText(quoteQuery.error, "We couldn't get the fee. Try again.")}
              onRetry={() => void quoteQuery.refetch()}
            />
          ) : null}
          {asked ? (
            <DetailRows
              rows={[
                { label: 'Amount', value: formatMoney(quote?.amount, decimals) },
                { label: 'Fee', value: quote ? formatMoney(quote.fee, decimals) : null },
                ...(quote?.destination ? [{ label: 'To', value: quote.destination }] : []),
                { label: 'You receive', value: quote ? formatMoney(quote.receive, decimals) : null, emphasis: true },
              ]}
            />
          ) : null}
        </View>
      </BottomSheet>

      <PinSheet
        visible={step === 'pin'}
        onClose={() => setStep('to-amount')}
        onClosed={() => {
          if (step === 'to-amount') setStep('amount');
          if (step === 'done' && outcome.current) onOutcome(outcome.current);
        }}
        title="Confirm withdrawal"
        amount={quote ? formatMoney(quote.amount, decimals) : undefined}
        recipient={quote?.destination ?? undefined}
        onSubmit={submit}
        onUnknownOutcome={onUnknown}
        testID="withdraw-pin"
      >
        {quote ? (
          <Text variant="caption" color="textSecondary" align="center">
            {`Fee ${formatMoney(quote.fee, decimals)}. You receive ${formatMoney(quote.receive, decimals)}.`}
          </Text>
        ) : null}
      </PinSheet>
    </>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.md },
});
