import React from 'react';
import { DetailRows } from '@/components/ui/DetailRows';
import { ResultState, type ResultStateProps } from '@/components/ui/ResultState';
import type { WithdrawOutcome, WithdrawReview } from './useWithdrawal';
import { accountTitle, type Money } from './WithdrawForm';

interface WithdrawResultProps {
  outcome: WithdrawOutcome;
  review: WithdrawReview;
  money: Money;
  onViewTransactions: () => void;
  onDone: () => void;
  onConfirmAgain: () => void;
  onEdit: () => void;
}

type Shown = Pick<ResultStateProps, 'status' | 'title' | 'body' | 'primary' | 'secondary'>;

/** What the server said. Never "successful": the server only says the withdrawal has started. */
export function WithdrawResult({ outcome, review, money, ...actions }: WithdrawResultProps) {
  const { quote, account } = review;
  const refused = outcome.kind === 'refused';
  return (
    <ResultState
      {...describe(outcome, actions)}
      amount={money(quote.amount)}
      testID={`withdraw-${outcome.kind}`}
    >
      <DetailRows
        rows={[
          { label: 'To', value: accountTitle(account) },
          { label: 'Fee', value: money(quote.fee) },
          ...(refused ? [] : [{ label: 'Leaves your wallet', value: money(quote.total), emphasis: true }]),
        ]}
      />
    </ResultState>
  );
}

function describe(
  outcome: WithdrawOutcome,
  {
    onViewTransactions,
    onDone,
    onConfirmAgain,
    onEdit,
  }: Pick<WithdrawResultProps, 'onViewTransactions' | 'onDone' | 'onConfirmAgain' | 'onEdit'>,
): Shown {
  const transactions = { label: 'View transactions', onPress: onViewTransactions };
  const done = { label: 'Done', onPress: onDone };
  switch (outcome.kind) {
    case 'sent':
      return {
        status: 'pending',
        title: 'Your withdrawal is on its way',
        body: 'It has started but is not finished yet. Your transactions show when it arrives.',
        primary: done,
        secondary: transactions,
      };
    case 'checking':
      return {
        status: 'pending',
        title: "We're checking this withdrawal",
        body: `${outcome.note ?? "We didn't get an answer, so it may have gone through."} Look in your transactions first. If it isn't there, confirm again: the same withdrawal is never paid twice.`,
        primary: transactions,
        secondary: { label: 'Confirm again', onPress: onConfirmAgain },
      };
    case 'refused':
      return {
        status: 'failed',
        title: 'Withdrawal not sent',
        body: outcome.message,
        primary: { label: 'Back to withdrawal', onPress: onEdit },
        secondary: done,
      };
  }
}
