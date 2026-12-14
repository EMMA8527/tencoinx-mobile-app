import React from 'react';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { DetailRows, type DetailItem } from '@/components/ui/DetailRows';
import { ResultState } from '@/components/ui/ResultState';
import { usePayApi } from '@/contexts/app/PayApiContext';
import { formatMoney } from './money';
import type { SendDetails } from './sendAttempt';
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

export interface SentOutcomeProps {
  details: SendDetails;
  transfer: SentTransfer;
  /** After an earlier try that got no answer. */
  repeated: boolean;
  onDone: () => void;
}

/** The money has moved: the recipient in full (D-020), and the stored transaction's own fee, total and time. */
export function SentOutcome({ details, transfer, repeated, onDone }: SentOutcomeProps) {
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

  const symbol = details.currencySymbol;
  const name = transfer.recipientName ?? details.recipientName;
  const username = transfer.recipientUsername ?? details.recipientUsername;
  const rows: DetailItem[] = [{ label: 'To', value: name }];
  if (username) rows.push({ label: 'Username', value: `@${username}` });
  if (details.note) rows.push({ label: 'Note', value: details.note });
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
      body={repeated ? `The money is in ${name}'s wallet. It was sent once, however many times you tried.` : `The money is in ${name}'s wallet.`}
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

/** The server's refusal came late, after "still checking" was shown. */
export function RefusedOutcome({ details, message, onEdit, onDone }: { details: SendDetails; message: string; onEdit: () => void; onDone: () => void }) {
  return (
    <ResultState
      testID="send-refused"
      status="failed"
      title="Not sent"
      amount={formatMoney(details.amount, details.currencySymbol)}
      body={message}
      primary={{ label: 'Change the transfer', onPress: onEdit }}
      secondary={{ label: 'Close', onPress: onDone }}
    />
  );
}
