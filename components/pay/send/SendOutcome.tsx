import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { DetailRows, type DetailItem } from '@/components/ui/DetailRows';
import { ResultState } from '@/components/ui/ResultState';
import { usePayApi } from '@/contexts/app/PayApiContext';
import { spacing } from '@/constants/layout';
import { formatMoney } from './money';
import type { SendAttempt } from './sendAttempt';
import { parseReceipt, type SentReceipt, type SentTransfer } from './sendData';

const DATE_FORMAT: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' };

function formatDate(iso: string): string | null {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date.toLocaleString('en-GB', DATE_FORMAT);
}

/** The route params app/pay/fiat-receipt.tsx reads, as the Pay tab fills them. */
function receiptParams(reference: string, receipt: SentReceipt): Record<string, string> {
  return {
    txId: reference,
    type: receipt.type.toLowerCase(),
    title: receipt.title,
    amount: receipt.amount,
    totalAmount: receipt.total ?? receipt.amount,
    ...(receipt.fee === null ? {} : { fee: receipt.fee }),
    status: receipt.status,
    date: receipt.date,
    sub: receipt.sub,
    direction: receipt.direction,
    currencyCode: receipt.currency,
    currencySymbol: receipt.symbol,
    formattedAmount: receipt.formattedAmount,
    statusLabel: receipt.statusLabel,
    relativeTime: receipt.relativeTime,
    hasReceipt: String(receipt.hasReceipt),
  };
}

/** The money has moved: the recipient in full (D-020), and the stored transaction's own fee, total and time. */
export function SentOutcome({ attempt, transfer, onDone }: { attempt: SendAttempt; transfer: SentTransfer; onDone: () => void }) {
  const router = useRouter();
  const { getPayTransaction } = usePayApi();
  const { reference } = transfer;
  const { data: receipt, isPending } = useQuery({
    queryKey: ['api', 'pay-transaction', reference],
    queryFn: async (): Promise<SentReceipt | null> => {
      const body: unknown = await getPayTransaction(reference);
      return parseReceipt(body);
    },
  });

  const symbol = attempt.currencySymbol;
  const name = transfer.recipientName ?? attempt.recipientName;
  const username = transfer.recipientUsername ?? attempt.recipientUsername;
  const rows: DetailItem[] = [{ label: 'To', value: name }];
  if (username) rows.push({ label: 'Username', value: `@${username}` });
  if (attempt.note) rows.push({ label: 'Note', value: attempt.note });
  // A dash while the stored transaction loads; left out when it cannot be read, because the transfer itself is done
  if (receipt || isPending) {
    rows.push(
      { label: 'Fee', value: receipt?.fee ? formatMoney(receipt.fee, symbol) : null },
      { label: 'Total paid', value: receipt?.total ? formatMoney(receipt.total, symbol) : null },
      { label: 'Date', value: receipt ? formatDate(receipt.date) : null },
    );
  }
  rows.push({ label: 'Reference', value: reference, overflow: 'middle', copyLabel: 'Copy reference', copiedMessage: 'Reference copied' });

  return (
    <ResultState
      testID="send-sent"
      status="success"
      title="Sent"
      amount={formatMoney(transfer.amount, symbol)}
      body={`The money is in ${name}'s wallet.`}
      primary={{ label: 'Done', onPress: onDone }}
      secondary={
        receipt?.hasReceipt
          ? { label: 'View receipt', onPress: () => router.push({ pathname: '/pay/fiat-receipt', params: receiptParams(reference, receipt) }) }
          : undefined
      }
    >
      <DetailRows rows={rows} />
    </ResultState>
  );
}

export interface CheckingOutcomeProps {
  attempt: SendAttempt;
  /** Asks for the PIN and sends the same attempt, with the same key. */
  onRetry: () => void;
  onViewTransactions: () => void;
  onStartNew: () => void;
}

/** No answer came. Never called failed: the same key finds the transfer if it went through, and sends it if it did not. */
export function CheckingOutcome({ attempt, onRetry, onViewTransactions, onStartNew }: CheckingOutcomeProps) {
  const { recipientName, recipientUsername, amount, currencySymbol } = attempt;
  return (
    <ResultState
      testID="send-checking"
      status="pending"
      title="We're still checking this transfer"
      amount={formatMoney(amount, currencySymbol)}
      body="We didn't get an answer, so it may have gone through. It's safe to try again here: if it was sent, it won't be sent twice."
      primary={{ label: 'Try again', onPress: onRetry }}
      secondary={{ label: 'View transactions', onPress: onViewTransactions }}
    >
      <View style={styles.details}>
        <DetailRows
          rows={[
            { label: 'To', value: recipientName },
            ...(recipientUsername ? [{ label: 'Username', value: `@${recipientUsername}` }] : []),
          ]}
        />
        <Button label="Start a new transfer" variant="text" onPress={onStartNew} style={styles.startNew} testID="send-start-new" />
      </View>
    </ResultState>
  );
}

/** The server's refusal came late, after "still checking" was shown. */
export function RefusedOutcome({ attempt, message, onEdit, onDone }: { attempt: SendAttempt; message: string; onEdit: () => void; onDone: () => void }) {
  return (
    <ResultState
      testID="send-refused"
      status="failed"
      title="Not sent"
      amount={formatMoney(attempt.amount, attempt.currencySymbol)}
      body={message}
      primary={{ label: 'Change the transfer', onPress: onEdit }}
      secondary={{ label: 'Close', onPress: onDone }}
    />
  );
}

const styles = StyleSheet.create({
  details: { gap: spacing.sm },
  startNew: { alignSelf: 'center' },
});
