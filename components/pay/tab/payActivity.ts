/** Reads the wallet's history rows (GET /pay/transactions). Pure: imports types only. */
import type { StatusChipProps } from '@/components/ui/StatusChip';
import type { TransactionDirection } from '@/components/ui/TransactionRow';

/** A row as the server sends it (`TransactionHistoryItem`): amounts are decimal strings. */
export interface PayActivityItem {
  id: string;
  type: string;
  reference: string;
  title: string;
  sub: string;
  status: string;
  statusLabel: string;
  amountLocal: string;
  totalAmount: string;
  fee: string;
  formattedAmount: string;
  direction: string;
  currency: string;
  symbol: string;
  date: string;
  time: string;
  hasReceipt: boolean;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const str = (value: unknown): string => (typeof value === 'string' ? value : typeof value === 'number' ? String(value) : '');

function parseItem(raw: unknown): PayActivityItem | null {
  if (!isRecord(raw)) return null;
  const reference = str(raw.reference);
  const formattedAmount = str(raw.formattedAmount);
  // Without these two a row can neither be opened nor say what it is worth
  if (!reference || !formattedAmount) return null;
  return {
    id: str(raw.id) || reference,
    type: str(raw.type),
    reference,
    title: str(raw.title) || 'Transaction',
    sub: str(raw.sub),
    status: str(raw.status),
    statusLabel: str(raw.statusLabel) || str(raw.status),
    amountLocal: str(raw.amountLocal),
    totalAmount: str(raw.totalAmount),
    fee: str(raw.fee),
    formattedAmount,
    direction: str(raw.direction),
    currency: str(raw.currency),
    symbol: str(raw.symbol),
    date: str(raw.date),
    time: str(raw.time),
    hasReceipt: raw.hasReceipt === true,
  };
}

/** The rows of a history answer, with or without its `data` envelope. O(n). */
export function parsePayActivity(payload: unknown): PayActivityItem[] {
  const body = isRecord(payload) && isRecord(payload.data) ? payload.data : payload;
  const rows = isRecord(body) && Array.isArray(body.items) ? body.items : [];
  return rows.map(parseItem).filter((item): item is PayActivityItem => item !== null);
}

export function activityDirection(item: Pick<PayActivityItem, 'direction'>): TransactionDirection {
  return item.direction === 'credit' ? 'in' : 'out';
}

export function activityStatus(item: Pick<PayActivityItem, 'status' | 'statusLabel'>): StatusChipProps | undefined {
  if (!item.statusLabel) return undefined;
  switch (item.status.toUpperCase()) {
    case 'COMPLETED':
      return { label: item.statusLabel, tone: 'success' };
    case 'PENDING':
    case 'PROCESSING':
      return { label: item.statusLabel, tone: 'warning' };
    case 'FAILED':
    case 'CANCELLED':
      return { label: item.statusLabel, tone: 'danger' };
    default:
      // A status this build does not know is named, never guessed
      return { label: item.statusLabel, tone: 'neutral' };
  }
}

/** The receipt's route params, the same names the old Pay tab sent, plus the fee and total the receipt already reads. */
export function receiptParams(item: PayActivityItem): Record<string, string> {
  return {
    txId: item.reference,
    type: item.type,
    title: item.title,
    amount: item.amountLocal.replace(/^-/, ''),
    fee: item.fee,
    totalAmount: item.totalAmount,
    status: item.status,
    date: item.date,
    sub: item.sub,
    direction: item.direction || item.type,
    currencyCode: item.currency,
    currencySymbol: item.symbol,
    formattedAmount: item.formattedAmount,
    statusLabel: item.statusLabel,
    relativeTime: item.time,
    hasReceipt: String(item.hasReceipt),
  };
}
