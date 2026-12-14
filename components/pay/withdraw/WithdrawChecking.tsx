import React, { useRef, useState } from 'react';
import { AttemptChecking } from '@/components/attempts/AttemptChecking';
import { PinSheet } from '@/components/ui/PinSheet';
import { Text } from '@/components/ui/Text';
import type { WithdrawAttempt } from './withdrawAttempt';
import { withdrawMoney, withdrawRows } from './withdrawText';

interface WithdrawCheckingProps {
  attempt: WithdrawAttempt;
  note?: string;
  /** The fee in percent as it is now; null while not known. */
  feePercentNow: number | null;
  /** Sends this withdrawal again, under its key. Rejects with what the PIN sheet should show. */
  onSubmit: (pin: string) => Promise<void>;
  /** The PIN sheet has gone: show what came of it, if anything did. */
  onClosed: () => void;
  onForgotPin: () => void;
  onViewTransactions: () => void;
  onStartAnother: () => void;
}

/** A withdrawal with no clear answer, from now or from an earlier visit, and the PIN to try it again. */
export function WithdrawChecking({ attempt, note, feePercentNow, onSubmit, onClosed, onForgotPin, onViewTransactions, onStartAnother }: WithdrawCheckingProps) {
  const [pinOpen, setPinOpen] = useState(false);
  const forgotPin = useRef(false);
  const feeChanged = feePercentNow !== null && feePercentNow !== attempt.feePercent;
  return (
    <>
      <AttemptChecking
        testID="withdraw-checking"
        noun="withdrawal"
        amount={withdrawMoney(attempt, attempt.amount)}
        rows={withdrawRows(attempt)}
        sentAt={attempt.sentAt}
        note={note}
        onRetry={() => setPinOpen(true)}
        onViewTransactions={onViewTransactions}
        onStartAnother={onStartAnother}
      />
      <PinSheet
        testID="withdraw-retry-pin"
        visible={pinOpen}
        onClose={() => setPinOpen(false)}
        onClosed={() => {
          if (forgotPin.current) {
            forgotPin.current = false;
            onForgotPin();
          } else onClosed();
        }}
        onForgotPin={() => {
          forgotPin.current = true;
          setPinOpen(false);
        }}
        title="Try this withdrawal again"
        amount={withdrawMoney(attempt, attempt.amount)}
        recipient={`To ${attempt.accountLabel}`}
        onSubmit={async (pin) => {
          await onSubmit(pin);
          setPinOpen(false);
        }}
      >
        <Text variant="caption" color="textSecondary" align="center" tabular>
          {feeChanged
            ? `The fee is now ${feePercentNow}%. It applies if the first try didn't go through.`
            : `${withdrawMoney(attempt, attempt.total)} leaves your wallet, with the fee`}
        </Text>
      </PinSheet>
    </>
  );
}
