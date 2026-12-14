import React from 'react';
import { DetailRows } from '@/components/ui/DetailRows';
import { ResultState } from '@/components/ui/ResultState';
import type { WithdrawOutcome } from './useWithdrawal';
import { withdrawMoney, withdrawRows } from './withdrawText';

interface WithdrawResultProps {
  outcome: Exclude<WithdrawOutcome, { kind: 'checking' }>;
  onViewTransactions: () => void;
  onDone: () => void;
  onEdit: () => void;
}

/** What the server said. Never "successful": the server only says the withdrawal has started. */
export function WithdrawResult({ outcome, onViewTransactions, onDone, onEdit }: WithdrawResultProps) {
  const { details } = outcome;
  const done = { label: 'Done', onPress: onDone };
  const amount = withdrawMoney(details, details.amount);
  if (outcome.kind === 'refused') {
    return (
      <ResultState
        testID="withdraw-refused"
        status="failed"
        title="Withdrawal not sent"
        amount={amount}
        body={outcome.message}
        primary={{ label: 'Back to withdrawal', onPress: onEdit }}
        secondary={done}
      >
        <DetailRows rows={withdrawRows(details).slice(0, 2)} />
      </ResultState>
    );
  }
  return (
    <ResultState
      testID="withdraw-sent"
      status="pending"
      title="Your withdrawal is on its way"
      amount={amount}
      body={
        outcome.repeated
          ? 'This is the withdrawal you tried before. It is paid once, however many times you tried. Your transactions show when it arrives.'
          : 'It has started but is not finished yet. Your transactions show when it arrives.'
      }
      primary={done}
      secondary={{ label: 'View transactions', onPress: onViewTransactions }}
    >
      <DetailRows rows={withdrawRows(details)} />
    </ResultState>
  );
}
