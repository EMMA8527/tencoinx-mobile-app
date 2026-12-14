/**
 * Turns what the three history endpoints answer into the typed shapes of `types.ts`. Pure, no value imports.
 * The answers arrive as `unknown` (services/api.ts types them `any`): every field is checked here, once, so no screen
 * reads an unchecked value. A row without the fields it cannot do without is dropped and counted, never guessed at.
 */
import type {
  CryptoTx,
  Direction,
  MoneySummary,
  MoneyTx,
  TradeSummary,
  TradeTx,
  TxPage,
} from './types';

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** A non-empty string, or null. */
function text(record: JsonRecord, key: string): string | null {
  const value = record[key];
  return typeof value === 'string' && value.trim().length > 0 ? value : null;
}

/** A decimal as the server sends it: a string, or a number from a field the server still sends as one. Never reformatted. */
function decimal(record: JsonRecord, key: string): string | null {
  const value = record[key];
  if (typeof value === 'string' && value.trim().length > 0) return value.trim();
  return typeof value === 'number' && Number.isFinite(value) ? String(value) : null;
}

function bool(record: JsonRecord, key: string): boolean | null {
  const value = record[key];
  return typeof value === 'boolean' ? value : null;
}

function count(record: JsonRecord, key: string, fallback: number): number {
  const value = record[key];
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : fallback;
}

function direction(record: JsonRecord, fallback: Direction): Direction {
  const value = record.direction;
  return value === 'credit' || value === 'debit' ? value : fallback;
}

const ISO_TIME = /^\d{4}-\d{2}-\d{2}T/;

/** The creation time as ISO text. A date without a time ("2026-12-14") is not enough to place a row in a day. */
function createdAt(record: JsonRecord): string | null {
  const value = text(record, 'createdAt') ?? text(record, 'date');
  return value !== null && ISO_TIME.test(value) && !Number.isNaN(new Date(value).getTime()) ? value : null;
}

export class UnreadableAnswerError extends Error {
  constructor(what: string) {
    super(`We couldn't read the ${what} the server sent. Pull down to try again.`);
    this.name = 'UnreadableAnswerError';
  }
}

// --------------------------------------------------------------------------------------------------------------------
// Rows
// --------------------------------------------------------------------------------------------------------------------

const MONEY_CREDIT_TYPES: readonly string[] = ['DEPOSIT', 'RECEIVE'];

const ABOVE_ZERO = /^(?=.*[1-9])\d+(\.\d+)?$/;

/** `recoveredAmount`, "0.00" on almost every row. Only a plain amount above zero on a withdrawal says anything. */
function takenBack(record: JsonRecord, type: string): string | null {
  const value = decimal(record, 'recoveredAmount');
  return type === 'WITHDRAW' && value !== null && ABOVE_ZERO.test(value) ? value : null;
}

/** One fiat wallet row, or null when it lacks what it needs. */
export function parseMoneyTx(raw: unknown): MoneyTx | null {
  if (!isRecord(raw)) return null;
  const id = text(raw, 'id');
  const reference = text(raw, 'reference');
  const type = text(raw, 'type');
  const status = text(raw, 'status');
  const amount = decimal(raw, 'amountLocal');
  const totalAmount = decimal(raw, 'totalAmount');
  const formattedAmount = text(raw, 'formattedAmount');
  const created = createdAt(raw);
  if (!id || !reference || !type || !status || amount === null || totalAmount === null || !formattedAmount || !created) return null;
  return {
    kind: 'money',
    id,
    reference,
    type: type.toUpperCase(),
    title: text(raw, 'title') ?? 'Transaction',
    sub: text(raw, 'sub') ?? '',
    status,
    statusLabel: text(raw, 'statusLabel') ?? status,
    amount,
    totalAmount,
    fee: decimal(raw, 'fee') ?? '0',
    formattedAmount,
    direction: direction(raw, MONEY_CREDIT_TYPES.includes(type.toUpperCase()) ? 'credit' : 'debit'),
    currency: text(raw, 'currency') ?? '',
    symbol: text(raw, 'symbol') ?? '',
    createdAt: created,
    hasReceipt: raw.hasReceipt === true,
    takenBack: takenBack(raw, type.toUpperCase()),
  };
}

/** One on-chain row, or null. */
export function parseCryptoTx(raw: unknown): CryptoTx | null {
  if (!isRecord(raw)) return null;
  const id = text(raw, 'id');
  const reference = text(raw, 'reference');
  const status = text(raw, 'status');
  const amount = decimal(raw, 'amount');
  const tokenSymbol = text(raw, 'tokenSymbol');
  const created = createdAt(raw);
  if (!id || !reference || !status || amount === null || !tokenSymbol || !created) return null;
  const type = (text(raw, 'type') ?? 'deposit').toLowerCase();
  const incoming = raw.txType === 'incoming';
  const blockchain = text(raw, 'blockchain') ?? '';
  return {
    kind: 'crypto',
    id,
    reference,
    type,
    title: text(raw, 'title') ?? `${tokenSymbol} transaction`,
    sub: text(raw, 'sub') ?? '',
    status,
    statusLabel: text(raw, 'statusLabel') ?? status,
    amount,
    networkFee: decimal(raw, 'networkFee') ?? decimal(raw, 'fee') ?? '0',
    platformFee: decimal(raw, 'platformFee'),
    direction: direction(raw, incoming ? 'credit' : 'debit'),
    tokenSymbol,
    tokenName: text(raw, 'tokenName') ?? tokenSymbol,
    blockchain,
    // B96: the display name, falling back to the stored slug when an older server does not send one
    blockchainName: text(raw, 'blockchainName') ?? blockchain,
    contractAddress: text(raw, 'contractAddress'),
    fromAddress: text(raw, 'fromAddress'),
    toAddress: text(raw, 'toAddress'),
    txHash: text(raw, 'txHash') ?? text(raw, 'hash'),
    explorerUrl: text(raw, 'explorerUrl'),
    confirmation: text(raw, 'confirmation'),
    confirmed: bool(raw, 'confirmed'),
    confirmedAt: text(raw, 'confirmedAt'),
    note: text(raw, 'note'),
    createdAt: created,
    hasReceipt: raw.hasReceipt === true,
  };
}

/** One buy or sale, or null. */
export function parseTradeTx(raw: unknown): TradeTx | null {
  if (!isRecord(raw)) return null;
  const id = text(raw, 'id');
  const reference = text(raw, 'reference');
  const side = text(raw, 'type')?.toLowerCase();
  const status = text(raw, 'status');
  const cryptoAmount = decimal(raw, 'cryptoAmount');
  const cryptoCurrency = text(raw, 'cryptoCurrency');
  const fiatAmount = decimal(raw, 'fiatAmount');
  const fiatCurrency = text(raw, 'fiatCurrency');
  const created = createdAt(raw);
  if (
    !id ||
    !reference ||
    (side !== 'buy' && side !== 'sell') ||
    !status ||
    cryptoAmount === null ||
    !cryptoCurrency ||
    fiatAmount === null ||
    !fiatCurrency ||
    !created
  ) {
    return null;
  }
  return {
    kind: 'trade',
    id,
    reference,
    side,
    status,
    saleState: text(raw, 'saleState'),
    title: text(raw, 'title') ?? `${side === 'buy' ? 'Bought' : 'Sold'} ${cryptoCurrency}`,
    cryptoAmount,
    cryptoCurrency,
    fiatAmount,
    fiatCurrency,
    fee: decimal(raw, 'fee') ?? '0',
    rate: decimal(raw, 'rate'),
    cryptoUsdPrice: decimal(raw, 'cryptoUsdPrice'),
    network: text(raw, 'network') ?? text(raw, 'blockchain') ?? '',
    address: text(raw, 'toAddress'),
    createdAt: created,
  };
}

// --------------------------------------------------------------------------------------------------------------------
// Pages
// --------------------------------------------------------------------------------------------------------------------

function parsePage<T extends MoneyTx | CryptoTx | TradeTx>(
  data: JsonRecord,
  parseItem: (raw: unknown) => T | null,
): TxPage<T> {
  const rawItems = data.items;
  if (!Array.isArray(rawItems)) throw new UnreadableAnswerError('transactions');
  const items: T[] = [];
  for (const raw of rawItems) {
    const item = parseItem(raw);
    if (item) items.push(item);
  }
  const page = Math.max(1, count(data, 'page', 1));
  return {
    items,
    page,
    totalPages: Math.max(page, count(data, 'totalPages', page)),
    total: count(data, 'total', items.length),
    dropped: rawItems.length - items.length,
  };
}

function parseMoneySummary(data: JsonRecord): MoneySummary | null {
  const analytics = data.analytics;
  if (!isRecord(analytics)) return null;
  const { totalSent, totalReceived, netFlow, txCount } = analytics;
  if (
    typeof totalSent !== 'number' ||
    typeof totalReceived !== 'number' ||
    typeof netFlow !== 'number' ||
    typeof txCount !== 'number'
  ) {
    return null;
  }
  return {
    symbol: text(data, 'symbol') ?? '',
    currency: text(data, 'currency') ?? '',
    totalSent,
    totalReceived,
    netFlow,
    txCount,
  };
}

function parseTradeSummary(data: JsonRecord): TradeSummary | null {
  const analytics = data.analytics;
  if (!isRecord(analytics)) return null;
  const currency = text(analytics, 'currency');
  const byCurrency = analytics.byCurrency;
  if (!currency || !isRecord(byCurrency)) return null;
  const own = byCurrency[currency];
  if (!isRecord(own)) return null;
  const spent = decimal(own, 'sent');
  const received = decimal(own, 'received');
  if (spent === null || received === null) return null;
  return { currency, spent, received, count: count(own, 'count', 0) };
}

/** `data` of GET /pay/transactions. */
export function parseMoneyPage(raw: unknown): TxPage<MoneyTx> & { summary: MoneySummary | null } {
  if (!isRecord(raw)) throw new UnreadableAnswerError('transactions');
  return { ...parsePage(raw, parseMoneyTx), summary: parseMoneySummary(raw) };
}

/** `data` of GET /crypto/transactions. Its totals add different coins together, so none are read. */
export function parseCryptoPage(raw: unknown): TxPage<CryptoTx> {
  if (!isRecord(raw)) throw new UnreadableAnswerError('transactions');
  return parsePage(raw, parseCryptoTx);
}

/** `data` of GET /crypto/trade-transactions. */
export function parseTradePage(raw: unknown): TxPage<TradeTx> & { summary: TradeSummary | null } {
  if (!isRecord(raw)) throw new UnreadableAnswerError('transactions');
  return { ...parsePage(raw, parseTradeTx), summary: parseTradeSummary(raw) };
}
