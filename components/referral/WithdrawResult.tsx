import React from 'react';
import { DetailRows } from '@/components/ui/DetailRows';
import { ResultState } from '@/components/ui/ResultState';
import { formatMoney } from './money';
import type { WithdrawOutcome } from './WithdrawFlow';

export interface WithdrawResultProps {
  outcome: WithdrawOutcome;
  /** Decimal places of the wallet currency. */
  decimals: number;
  onDone: () => void;
  /** Opens the Withdrawals history, where an unknown or pending outcome settles. */
  onViewHistory: () => void;
}

/** The outcome of a withdrawal. A reply that never came is "being checked" and says where to look: never "failed". */
export function WithdrawResult({ outcome, decimals, onDone, onViewHistory }: WithdrawResultProps) {
  if (outcome.kind === 'unknown') {
    return (
      <ResultState
        status="pending"
        title="Withdrawal is being checked"
        body="We didn't get an answer, so it may have gone through. Look in your withdrawal history before you try again."
        amount={formatMoney(outcome.amount, decimals)}
        primary={{ label: 'View withdrawals', onPress: onViewHistory }}
        secondary={{ label: 'Done', onPress: onDone }}
        testID="withdraw-result-unknown"
      />
    );
  }

  const { receipt } = outcome;
  const done = receipt.status === 'successful';
  return (
    <ResultState
      status={done ? 'success' : 'pending'}
      title={done ? 'Withdrawal sent' : 'Withdrawal is processing'}
      body={receipt.message ?? (done ? undefined : 'You can follow it in your withdrawal history.')}
      amount={formatMoney(receipt.receive, decimals)}
      primary={{ label: 'Done', onPress: onDone }}
      secondary={done ? undefined : { label: 'View withdrawals', onPress: onViewHistory }}
      testID="withdraw-result"
    >
      <DetailRows
        rows={[
          { label: 'Amount', value: formatMoney(receipt.amount, decimals) },
          { label: 'Fee', value: formatMoney(receipt.fee, decimals) },
          { label: 'You receive', value: formatMoney(receipt.receive, decimals), emphasis: true },
          { label: 'Reference', value: receipt.id, copyLabel: 'Copy withdrawal reference', overflow: 'middle' },
        ]}
      />
    </ResultState>
  );
}
