import { MockTransaction } from '@/types/general';
import {
  CryptoTransactionResponseItem,
  DatePeriod,
  DisplayTransaction,
  PayTransactionResponseItem,
  TransactionAnalytics,
  TradeTransactionResponseItem,
  TxCategory,
  TxStatus,
  TxStatusFilter,
} from '@/types/transactions.types';

export const normalizeTxStatus = (status?: string): TxStatus => {
  const value = String(status || '').toLowerCase();
  if (value === 'completed' || value === 'complete' || value === 'success' || value === 'confirmed') {
    return 'completed';
  }
  if (value === 'processing' || value === 'in_progress') {
    return 'processing';
  }
  if (value === 'failed' || value === 'failure' || value === 'cancelled' || value === 'rejected') {
    return 'failed';
  }
  return 'pending';
};

export const normalizePayType = (
  item: PayTransactionResponseItem,
): MockTransaction['type'] => {
  const direction = String(item.direction || '').toLowerCase();
  const icon = String(item.icon || '').toLowerCase();

  if (direction === 'debit' || direction === 'credit') {
    return direction as MockTransaction['type'];
  }
  if (
    icon === 'deposit' ||
    icon === 'withdraw' ||
    icon === 'send' ||
    icon === 'request' ||
    icon === 'receive' ||
    icon === 'card_fund'
  ) {
    return icon as MockTransaction['type'];
  }
  return item.formattedAmount?.trim().startsWith('-') ? 'debit' : 'credit';
};

export const parseTxAmount = (amount?: string | number): number => {
  if (typeof amount === 'number') return amount;
  const value = Number(String(amount || '0').replace(/[^0-9.-]/g, ''));
  return Number.isFinite(value) ? value : 0;
};

export const parseTxTimestamp = (value?: string | number): number => {
  if (!value) return Date.now();
  if (typeof value === 'number') return value;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? Date.now() : date.getTime();
};

export const formatTxDate = (value?: string | number): string => {
  if (!value) return new Date().toLocaleString();
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('en-US', {
    month: '2-digit',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const getPeriodStart = (period: DatePeriod): number => {
  const now = new Date();
  if (period === 'week') {
    const start = new Date(now);
    const day = start.getDay();
    const daysSinceMonday = day === 0 ? 6 : day - 1;
    start.setDate(start.getDate() - daysSinceMonday);
    start.setHours(0, 0, 0, 0);
    return start.getTime();
  }
  if (period === 'month') {
    return new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  }
  return new Date(now.getFullYear(), 0, 1).getTime();
};

export const getCategoryLabel = (category: TxCategory): string => {
  if (category === 'crypto') return 'Crypto';
  if (category === 'fiat') return 'Fiat';
  return 'Trade';
};

export const transformFiatTransactions = (
  rawItems: PayTransactionResponseItem[],
): DisplayTransaction[] => {
  return rawItems.map((item, index) => {
    const type = normalizePayType(item);
    const rawAmount = Math.abs(parseTxAmount(item.amountLocal || (item as any).amount));
    const isDebit =
      type === 'debit' ||
      type === 'withdraw' ||
      type === 'send' ||
      type === 'card_fund' ||
      item.formattedAmount?.trim().startsWith('-');
    const date = formatTxDate(item.date || (item as any).createdAt);

    return {
      id: item.id || item.reference || String(index),
      type,
      title: item.title || 'Transaction',
      sub: item.sub || (item as any).subtitle || item.statusLabel || 'Pay Transaction',
      amountLocal: isDebit ? -rawAmount : rawAmount,
      time: item.time || (item as any).relativeTime || date,
      status: normalizeTxStatus(item.status),
      reference: item.reference || item.id || String(index),
      date,
      method: (item as any).method || item.sub || 'Pay',
      category: 'fiat',
      timestamp: parseTxTimestamp(item.date || (item as any).createdAt),
      currency: item.currency,
      direction: item.direction,
      formattedAmount: item.formattedAmount,
      symbol: item.symbol,
      statusLabel: item.statusLabel,
      hasReceipt: item.hasReceipt,
      rawItem: item,
    };
  });
};

export const transformCryptoTransactions = (
  rawItems: CryptoTransactionResponseItem[],
): DisplayTransaction[] => {
  return rawItems.map((item, index) => {

    const rawAmount = Math.abs(parseTxAmount(item.amount));
    const isDebit = item.txType === 'outgoing';

    const date = formatTxDate(item.createdAt);

    return {
      id: item.id,
      type: (isDebit ? 'withdraw' : 'deposit') as MockTransaction['type'],
      title: item.title || `${item.tokenSymbol || 'Crypto'} Transaction`,
      sub: item.sub || `${item.tokenName || ''} · ${item.blockchain || ''}`,
      amountLocal: isDebit ? -rawAmount : rawAmount,
      time: item.time || date,
      status: normalizeTxStatus(item.status),
      reference: item.refId || item.id || String(index),
      date,
      method: item.blockchain || 'Crypto',
      category: 'crypto',
      timestamp: parseTxTimestamp(item.createdAt || item.date),
      currency: item.tokenSymbol,
      direction: item.txType,
      formattedAmount: item.formattedAmount,
      symbol: item.tokenSymbol,
      statusLabel: item.statusLabel,
      hasReceipt: item.hasReceipt,
      rawItem: item,
    };
  });
};

export const transformTradeTransactions = (
  rawItems: TradeTransactionResponseItem[],
): DisplayTransaction[] => {
  return rawItems.map((item, index) => {
    const isBuy = String(item.type || '').toLowerCase().includes('buy');
    const fiatAmount = Math.abs(parseTxAmount(item.fiatAmount || item.amountLocal));
    const date = formatTxDate(item.createdAt || item.date);

    return {
      id: item.id || item.refId || String(index),
      type: (isBuy ? 'withdraw' : 'deposit') as MockTransaction['type'],
      title: item.title || `${isBuy ? 'Bought' : 'Sold'} ${item.cryptoCurrency || item.tokenSymbol || 'Crypto'}`,
      sub: item.sub || `${item.cryptoAmount || item.amount || '0'} ${item.cryptoCurrency || item.tokenSymbol || ''}`,
      amountLocal: isBuy ? -fiatAmount : fiatAmount,
      time: item.time || date,
      status: normalizeTxStatus(item.status),
      reference: item.reference || item.refId || item.id || String(index),
      date,
      method: item.network || item.blockchain || 'Trade',
      category: 'trade',
      timestamp: parseTxTimestamp(item.createdAt || item.date),
      currency: item.fiatCurrency || item.currency,
      direction: isBuy ? 'debit' : 'credit',
      formattedAmount: `${isBuy ? '-' : '+'}${fiatAmount} ${item.fiatCurrency || item.currency || ''}`.trim(),
      symbol: item.cryptoCurrency || item.tokenSymbol,
      statusLabel: item.statusLabel,
      hasReceipt: item.hasReceipt,
      rawItem: item,
    };
  });
};

export const filterTransactionsList = (
  transactions: DisplayTransaction[],
  options: {
    datePeriod: DatePeriod;
    statusFilter: TxStatusFilter;
    searchQuery: string;
  },
): DisplayTransaction[] => {
  const periodStart = getPeriodStart(options.datePeriod);
  let txs = transactions.filter((t) => t.timestamp >= periodStart);

  if (options.statusFilter !== 'all') {
    txs = txs.filter((t) => t.status === options.statusFilter);
  }

  if (options.searchQuery.trim()) {
    const query = options.searchQuery.trim().toLowerCase();
    txs = txs.filter((t) =>
      [
        t.title,
        t.sub,
        t.reference,
        t.date,
        t.time,
        t.statusLabel,
        t.status,
        t.currency,
        t.formattedAmount,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query)),
    );
  }

  return txs;
};

export const computeAnalytics = (
  transactions: DisplayTransaction[],
  datePeriod: DatePeriod,
): TransactionAnalytics => {
  const cutoff = getPeriodStart(datePeriod);
  const periodTxs = transactions.filter((t) => t.timestamp >= cutoff);
  let totalSent = 0;
  let totalReceived = 0;

  periodTxs.forEach((tx) => {
    if (tx.amountLocal < 0) {
      totalSent += Math.abs(tx.amountLocal);
    } else if (tx.amountLocal > 0) {
      totalReceived += tx.amountLocal;
    }
  });

  return {
    totalSent,
    totalReceived,
    netFlow: totalReceived - totalSent,
    txCount: periodTxs.length,
  };
};
