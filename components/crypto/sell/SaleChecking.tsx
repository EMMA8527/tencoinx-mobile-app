import React, { useEffect, useState } from 'react';
import { DetailRows } from '@/components/ui/DetailRows';
import { PinSheet } from '@/components/ui/PinSheet';
import { ResultState } from '@/components/ui/ResultState';
import { formatCoinAmount } from '../transfer/transferMath';
import type { SaleAttempt } from './saleAttempt';
import type { PlaceSaleResult } from './usePlaceSale';
import { useFindSale } from './useSalePolling';

export interface SaleCheckingProps {
  attempt: SaleAttempt;
  /** The server has since said this sale ended, or was never made. */
  over: boolean;
  /** Back to a new sale. */
  onOver: () => void;
  /** The sale is on the server after all. */
  onFound: (reference: string) => void;
  /** Sends the same sale again, under the same key. */
  onRetry: (pin: string) => Promise<PlaceSaleResult>;
  onForgotPin: () => void;
  onSeeTransactions: () => void;
}

/**
 * A sale was sent and no clear answer came back. The server's list is watched for it, and sending it again is offered:
 * the key is the same, so the server answers with the first sale if there is one.
 */
export function SaleChecking({ attempt, over, onOver, onFound, onRetry, onForgotPin, onSeeTransactions }: SaleCheckingProps) {
  const [pinOpen, setPinOpen] = useState(false);
  const [forgotPin, setForgotPin] = useState(false);
  const [placed, setPlaced] = useState<string | null>(null);
  const found = useFindSale(attempt).data;
  const selling = `${formatCoinAmount(attempt.amount)} ${attempt.token}`;

  const foundReference = found?.reference;
  useEffect(() => {
    // Not while the PIN sheet is up: iOS cannot leave the screen under a sheet
    if (foundReference && !pinOpen) onFound(foundReference);
  }, [foundReference, pinOpen, onFound]);

  return (
    <>
      <ResultState
        testID="sale-checking"
        status="pending"
        title="We're checking your sale"
        body={
          found === null
            ? "We didn't get an answer, and your sale isn't in your transactions yet. It may still appear. Trying again is safe: this sale can't go through twice."
            : "We didn't get an answer, so your sale may have gone through. We're looking for it now."
        }
        primary={{ label: 'Try again', onPress: () => setPinOpen(true) }}
        secondary={{ label: 'See transactions', onPress: onSeeTransactions }}
      >
        <DetailRows
          rows={[
            { label: 'You sell', value: selling },
            { label: 'Network', value: attempt.networkName },
            { label: 'Paid to', value: attempt.payoutLabel },
          ]}
        />
      </ResultState>
      <PinSheet
        testID="sale-retry-pin"
        visible={pinOpen}
        onClose={() => setPinOpen(false)}
        onClosed={() => {
          if (placed) onFound(placed);
          else if (over) onOver();
          else if (forgotPin) {
            setForgotPin(false);
            onForgotPin();
          }
        }}
        title="Try this sale again"
        amount={selling}
        recipient={`Paid to ${attempt.payoutLabel}`}
        onForgotPin={() => {
          setForgotPin(true);
          setPinOpen(false);
        }}
        onSubmit={async (pin) => {
          const result = await onRetry(pin);
          if (result.kind === 'placed') setPlaced(result.reference);
          setPinOpen(false);
        }}
      />
    </>
  );
}
