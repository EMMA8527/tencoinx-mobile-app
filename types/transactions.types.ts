import { TxStatus as PayTxStatus } from '@/types/general';
import { PayTransactionResponseItem, PayTransactionsPayload } from '@/types/pay.types';

export type TxStatus = PayTxStatus;

export const DEFAULT_TRANSACTION_ANALYTICS: TransactionAnalytics = {
  totalSent: 0,
  totalReceived: 0,
  netFlow: 0,
  txCount: 0,
};

export type { PayTransactionResponseItem, PayTransactionsPayload };

export type TransactionAnalytics = {
  totalSent: number;
  totalReceived: number;
  netFlow: number;
  txCount: number;
};
