import { MockTransaction, TxStatus as PayTxStatus } from '@/types/general';
import { PayTransactionResponseItem, PayTransactionsPayload } from '@/types/pay.types';

export type TxStatus = PayTxStatus;
export type TxStatusFilter = 'all' | TxStatus;
export type DatePeriod = 'week' | 'month' | 'year';
export type TxCategory = 'crypto' | 'fiat' | 'trade';

export const DEFAULT_TRANSACTION_ANALYTICS: TransactionAnalytics = {
  totalSent: 0,
  totalReceived: 0,
  netFlow: 0,
  txCount: 0,
};

export type { PayTransactionResponseItem, PayTransactionsPayload };

export type CryptoTransactionResponseItem = {
  id: string;
  refId: string;
  reference?: string;
  type?: string;
  icon?: string;
  title: string;
  sub: string;
  status: TxStatus;
  statusLabel?: string;
  totalAmount?: string;
  amountLocal?: string;
  amount?: string;
  fee?: string;
  networkFee?: string;
  gasFee?: string;
  platformFee?: string | null;
  txType?: 'incoming' | 'outgoing';
  direction?: 'credit' | 'debit';
  currency?: string;
  symbol?: string;
  tokenSymbol?: string;
  tokenName?: string;
  tokenTicker?: string;
  blockchain?: string;
  network?: string;
  protocol?: string | null;
  isNative?: boolean | null;
  decimals?: number | null;
  contractAddress?: string | null;
  fromAddress?: string | null;
  toAddress?: string | null;
  toAddresss?: string | null;
  senderAddress?: string | null;
  receiverAddress?: string | null;
  txHash?: string | null;
  hash?: string | null;
  explorerUrl?: string | null;
  confirmation?: string | null;
  confirmed?: boolean | null;
  confirmedAt?: string | null;
  note?: string | null;
  formattedAmount?: string;
  date?: string;
  time?: string;
  hasReceipt?: boolean;
  createdAt?: string;
  completedAt?: string | null;
};

export type TradeTransactionResponseItem = CryptoTransactionResponseItem & {
  fiatAmount?: string;
  fiatCurrency?: string;
  cryptoAmount?: string;
  cryptoCurrency?: string;
  rate?: string;
  cryptoUsdPrice?: string;
};

export type CryptoTransactionsPayload =
  | CryptoTransactionResponseItem[]
  | {
    items?: CryptoTransactionResponseItem[];
    transactions?: CryptoTransactionResponseItem[];
    data?: CryptoTransactionResponseItem[] | {
      items?: CryptoTransactionResponseItem[];
      total?: number;
      analytics?: TransactionAnalytics;
    };
    total?: number;
    analytics?: TransactionAnalytics;
  };

export type DisplayTransaction = MockTransaction & {
  category: TxCategory;
  timestamp: number;
  currency?: string;
  direction?: string;
  formattedAmount?: string;
  symbol?: string;
  statusLabel?: string;
  hasReceipt?: boolean;
  rawItem?: PayTransactionResponseItem | CryptoTransactionResponseItem;
};

export type TransactionAnalytics = {
  totalSent: number;
  totalReceived: number;
  netFlow: number;
  txCount: number;
};

export type TransactionExportScope = 'filtered' | '6m' | '1y' | 'all';

export const STATUS_FILTERS: { key: TxStatusFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: '🟡 Pending' },
  { key: 'processing', label: '🔵 Processing' },
  { key: 'completed', label: '🟢 Completed' },
  { key: 'failed', label: '🔴 Failed' },
];

export const PERIOD_LABELS: Record<DatePeriod, string> = {
  week: 'This Week',
  month: 'This Month',
  year: 'This Year',
};

export const STATUS_CONFIG: Record<
  TxStatus,
  { colorKey: 'warning' | 'info' | 'success' | 'danger' | 'textMuted'; label: string }
> = {
  pending: { colorKey: 'warning', label: 'Pending' },
  processing: { colorKey: 'info', label: 'Processing' },
  completed: { colorKey: 'success', label: 'Completed' },
  failed: { colorKey: 'danger', label: 'Failed' },
};
