import { compareAmounts, finalizeAmount, formatAmountDisplay, isPositiveAmount } from '../../ui/amountText';

/**
 * The rules of a crypto buy, apart from the UI. Pure; every amount is a decimal string and all arithmetic is exact.
 *
 * How a buy works on the server: placing the order takes no money. It answers with a bank account, and the customer pays
 * the order by sending exactly `amount` there. The order then moves PENDING, PROCESSING, and one final status.
 */

/** Pay by sending money to an account made for this order. */
export interface BankTransferStep {
  kind: 'bank_transfer';
  bankName: string;
  accountNumber: string;
  accountName: string;
  /** The exact figure to send: the amount, the processing fee and its VAT. */
  amount: string;
  reference: string | null;
  /** ISO time the account closes. The server does not send one yet (FINDINGS B159), so it is null today. */
  expiresAt: string | null;
}

/**
 * How the customer pays. One variant per method: a new one (mobile money approved on the phone, or by code) is added
 * here, and the compiler then points at `parsePayment` users and `PaymentStepView`, which must handle it.
 */
export type PaymentStep = BankTransferStep;

export const ORDER_STATUSES = ['pending', 'processing', 'completed', 'failed', 'cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface BuyOrder {
  reference: string;
  status: OrderStatus;
  fiatAmount: string;
  fiatCurrency: string;
  cryptoAmount: string;
  cryptoCurrency: string;
  network: string;
  createdAt: string;
  /** Null when the server's answer holds no payment details this app can show. */
  payment: PaymentStep | null;
}

/** An order this phone placed, with what only this phone knows about it. */
export interface SavedOrder {
  order: BuyOrder;
  /** The crypto amount the customer agreed to at review; the order can be priced again when it is placed. */
  quotedCrypto: string;
  networkName: string;
  /** The customer said the transfer is on its way. Changes wording only, never the order. */
  markedSent: boolean;
}

/** A request that may have placed an order. Sending it again with the same key finds that order, never a second one. */
export interface BuyAttempt {
  idempotencyKey: string;
  token: string;
  network: string;
  networkName: string;
  amount: string;
  currency: string;
  quotedCrypto: string;
  startedAt: number;
}

/** A price from the server. */
export interface BuyQuote {
  /** Names the server's price: asking again soon gives the same one, with the same age. */
  id: string | null;
  token: string;
  network: string;
  currency: string;
  fiatAmount: string;
  cryptoAmount: string;
}

/** Values from JSON, narrowed one field at a time. */
type Fields = Record<string, unknown>;

function isFields(value: unknown): value is Fields {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(source: Fields, key: string): string | null {
  const value = source[key];
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null;
}

const PLAIN_DECIMAL = /^\d+(?:\.\d+)?$/;

function decimal(source: Fields, key: string): string | null {
  const value = text(source, key);
  return value !== null && PLAIN_DECIMAL.test(value) ? value : null;
}

function isoTime(source: Fields, key: string): string | null {
  const value = text(source, key);
  return value !== null && Number.isFinite(Date.parse(value)) ? value : null;
}

/** Null for a word this app does not know: an unknown status changes nothing on screen. */
export function parseOrderStatus(value: unknown): OrderStatus | null {
  if (typeof value !== 'string') return null;
  const word = value.trim().toLowerCase();
  return ORDER_STATUSES.find((status) => status === word) ?? null;
}

/** `bankInfo` as the first answer and a repeated request both carry it. All or nothing: half an account is never shown. */
function parseBankInfo(value: unknown): PaymentStep | null {
  if (!isFields(value)) return null;
  const bankName = text(value, 'name');
  const accountNumber = text(value, 'accountNumber');
  const accountName = text(value, 'accountName');
  const amount = decimal(value, 'amountExpected');
  if (!bankName || !accountNumber || !accountName || !amount || !isPositiveAmount(amount)) return null;
  return {
    kind: 'bank_transfer',
    bankName,
    accountNumber,
    accountName,
    amount,
    reference: text(value, 'reference'),
    expiresAt: isoTime(value, 'expiresAt'),
  };
}

/** Reads the answer of POST /crypto/buy. Null when it is not an order. */
export function parseBuyOrder(data: unknown): BuyOrder | null {
  if (!isFields(data)) return null;
  const reference = text(data, 'reference');
  const status = parseOrderStatus(data.status);
  const fiatAmount = decimal(data, 'fiatAmount');
  const fiatCurrency = text(data, 'fiatCurrency');
  const cryptoAmount = decimal(data, 'cryptoAmount');
  const cryptoCurrency = text(data, 'cryptoCurrency');
  const createdAt = isoTime(data, 'createdAt');
  if (!reference || !status || !fiatAmount || !fiatCurrency || !cryptoAmount || !cryptoCurrency || !createdAt) return null;
  return {
    reference,
    status,
    fiatAmount,
    fiatCurrency,
    cryptoAmount,
    cryptoCurrency,
    network: text(data, 'cryptoNetwork') ?? '',
    createdAt,
    payment: parseBankInfo(data.bankInfo),
  };
}

/** Reads a buy quote (GET /crypto/trade-quote) from its exact string amounts. Null when they are missing. */
export function parseBuyQuote(data: unknown): BuyQuote | null {
  if (!isFields(data)) return null;
  const token = text(data, 'token');
  const network = text(data, 'network');
  const currency = text(data, 'fiatCurrency');
  const fiatAmount = decimal(data, 'fiatAmountExact');
  const cryptoAmount = decimal(data, 'cryptoAmountExact');
  if (!token || !network || !currency || !fiatAmount || !cryptoAmount || !isPositiveAmount(cryptoAmount)) return null;
  return { id: text(data, 'merchantReference'), token, network, currency, fiatAmount, cryptoAmount };
}

/** An order in the trade history (GET /crypto/trade-transactions): enough to name it, without how to pay it. */
export interface ListedOrder {
  reference: string;
  status: OrderStatus;
  fiatAmount: string;
  fiatCurrency: string;
  cryptoAmount: string;
  cryptoCurrency: string;
}

/** O(items). Rows that are not readable buys are left out. */
export function parseListedOrders(data: unknown): ListedOrder[] {
  if (!isFields(data) || !Array.isArray(data.items)) return [];
  const orders: ListedOrder[] = [];
  for (const item of data.items as readonly unknown[]) {
    if (!isFields(item) || item.type !== 'buy') continue;
    const reference = text(item, 'reference');
    const status = parseOrderStatus(item.status);
    const fiatAmount = decimal(item, 'fiatAmount');
    const fiatCurrency = text(item, 'fiatCurrency');
    const cryptoAmount = decimal(item, 'cryptoAmount');
    const cryptoCurrency = text(item, 'cryptoCurrency');
    if (!reference || !status || !fiatAmount || !fiatCurrency || !cryptoAmount || !cryptoCurrency) continue;
    orders.push({ reference, status, fiatAmount, fiatCurrency, cryptoAmount, cryptoCurrency });
  }
  return orders;
}

const STATUS_RANK: Record<OrderStatus, number> = { pending: 0, processing: 1, completed: 2, failed: 2, cancelled: 2 };

export function isFinalStatus(status: OrderStatus): boolean {
  return STATUS_RANK[status] === 2;
}

/** The order with the server's newer status. An older answer arriving late never moves it back. */
export function withStatus(order: BuyOrder, status: OrderStatus): BuyOrder {
  return STATUS_RANK[status] > STATUS_RANK[order.status] ? { ...order, status } : order;
}

/**
 * Where the customer stands.
 * - `pay`: send the transfer. `sent`: the customer says it is sent; the server has not seen it yet.
 * - `closed`: the account's time is up but the server has not closed the order. Never pay now; a payment may still land.
 * - `confirming`: the payment arrived and the crypto is on its way.
 * - `expired`: closed by the server without a payment.
 */
export type OrderPhase = 'pay' | 'sent' | 'closed' | 'confirming' | 'completed' | 'expired' | 'failed';

export function orderPhase(saved: Pick<SavedOrder, 'order' | 'markedSent'>, now: number): OrderPhase {
  const { order, markedSent } = saved;
  switch (order.status) {
    case 'pending': {
      const left = order.payment ? secondsLeft(order.payment.expiresAt, now) : null;
      if (left === 0) return 'closed';
      return markedSent ? 'sent' : 'pay';
    }
    case 'processing':
      return 'confirming';
    case 'completed':
      return 'completed';
    case 'cancelled':
      return 'expired';
    case 'failed':
      return 'failed';
  }
}

/** Whole seconds until `expiresAt`, never below 0. Null when there is no such time. */
export function secondsLeft(expiresAt: string | null, now: number): number | null {
  if (expiresAt === null) return null;
  const end = Date.parse(expiresAt);
  return Number.isFinite(end) ? Math.max(0, Math.ceil((end - now) / 1000)) : null;
}

/** "29:05", or "1:02:09" from an hour up. */
export function formatCountdown(seconds: number): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = pad(seconds % 60);
  return hours > 0 ? `${hours}:${pad(minutes)}:${rest}` : `${minutes}:${rest}`;
}

/** The exact difference of two plain decimals, or null when it would be negative or either is not one. */
export function subtractAmounts(from: string, take: string): string | null {
  if (!PLAIN_DECIMAL.test(from) || !PLAIN_DECIMAL.test(take)) return null;
  const decimals = (value: string) => value.split('.')[1] ?? '';
  const scale = Math.max(decimals(from).length, decimals(take).length);
  const units = (value: string) => BigInt((value.split('.')[0] ?? '') + decimals(value).padEnd(scale, '0'));
  const difference = units(from) - units(take);
  if (difference < 0n) return null;
  const digits = difference.toString().padStart(scale + 1, '0');
  return scale === 0 ? digits : `${digits.slice(0, -scale)}.${digits.slice(-scale)}`;
}

/** What is added to the amount bought: the payment's processing fee and its VAT, as one figure. */
export function addedCharges(order: BuyOrder): string | null {
  return order.payment ? subtractAmounts(order.payment.amount, order.fiatAmount) : null;
}

export function trimZeros(amount: string): string {
  return amount.includes('.') ? amount.replace(/\.?0+$/, '') : amount;
}

/** "₦5,053.75". At least 2 decimals; more are kept, because this can be a figure that must be paid exactly. */
export function formatFiat(amount: string, symbol: string): string {
  const [integer = '0', decimals = ''] = trimZeros(amount).split('.');
  return `${symbol}${formatAmountDisplay(`${integer}.${decimals.padEnd(2, '0')}`)}`;
}

/** "3.125 USDT", every decimal the server sent, without trailing zeros. */
export function formatCrypto(amount: string, ticker: string): string {
  return `${formatAmountDisplay(trimZeros(amount))} ${ticker}`;
}

/** The order gives another crypto amount than the one agreed at review. */
export function priceChange(saved: SavedOrder): 'less' | 'more' | null {
  const compared = compareAmounts(saved.order.cryptoAmount, saved.quotedCrypto);
  return compared === 0 ? null : compared < 0 ? 'less' : 'more';
}

/** Why an amount cannot be quoted. `max` null means no maximum is known. */
export type AmountIssue = 'empty' | 'below' | 'above';

export function amountIssue(amount: string, min: string | null, max: string | null): AmountIssue | null {
  const value = finalizeAmount(amount);
  if (!isPositiveAmount(value)) return 'empty';
  if (min !== null && compareAmounts(value, min) < 0) return 'below';
  if (max !== null && compareAmounts(value, max) > 0) return 'above';
  return null;
}

/**
 * A platform limit (a JSON number) as a decimal string. Null while the settings have not loaded, and for a minimum of 0,
 * which asks for nothing. A maximum of 0 is a limit, as on the server (B333): no buy goes through.
 */
export function limitText(kind: 'min' | 'max', limit: number): string | null {
  if (!Number.isFinite(limit) || limit < 0 || (kind === 'min' && limit === 0)) return null;
  const value = String(limit);
  return PLAIN_DECIMAL.test(value) ? value : null;
}

/** An unanswered attempt is worth repeating for this long; later, the price it was agreed at means nothing. */
export const ATTEMPT_LIFETIME_MS = 60 * 60 * 1000;

/** What this phone remembers about its buys, per customer. Newest order first. */
export interface BuyMemory {
  orders: SavedOrder[];
  attempt: BuyAttempt | null;
}

export const EMPTY_MEMORY: BuyMemory = { orders: [], attempt: null };
const MAX_SAVED_ORDERS = 10;

/** Adds or replaces one order. */
export function rememberOrder(memory: BuyMemory, saved: SavedOrder): BuyMemory {
  const known = memory.orders.some((item) => item.order.reference === saved.order.reference);
  const orders = known
    ? memory.orders.map((item) => (item.order.reference === saved.order.reference ? saved : item))
    : [saved, ...memory.orders].slice(0, MAX_SAVED_ORDERS);
  return { ...memory, orders };
}

export function forgetOrder(memory: BuyMemory, reference: string): BuyMemory {
  return { ...memory, orders: memory.orders.filter((item) => item.order.reference !== reference) };
}

function parseSavedPayment(value: unknown): PaymentStep | null {
  if (!isFields(value) || value.kind !== 'bank_transfer') return null;
  return parseBankInfo({ ...value, name: value.bankName, amountExpected: value.amount });
}

function parseSavedOrder(value: unknown): SavedOrder | null {
  if (!isFields(value) || !isFields(value.order)) return null;
  const stored = value.order;
  const order = parseBuyOrder({ ...stored, cryptoNetwork: stored.network, bankInfo: null });
  const quotedCrypto = decimal(value, 'quotedCrypto');
  if (!order || !quotedCrypto) return null;
  return {
    order: { ...order, payment: parseSavedPayment(stored.payment) },
    quotedCrypto,
    networkName: text(value, 'networkName') ?? order.network,
    markedSent: value.markedSent === true,
  };
}

function parseAttempt(value: unknown, now: number): BuyAttempt | null {
  if (!isFields(value) || typeof value.startedAt !== 'number') return null;
  if (now - value.startedAt > ATTEMPT_LIFETIME_MS) return null;
  const idempotencyKey = text(value, 'idempotencyKey');
  const token = text(value, 'token');
  const network = text(value, 'network');
  const amount = decimal(value, 'amount');
  const currency = text(value, 'currency');
  const quotedCrypto = decimal(value, 'quotedCrypto');
  if (!idempotencyKey || !token || !network || !amount || !currency || !quotedCrypto) return null;
  const networkName = text(value, 'networkName') ?? network;
  return { idempotencyKey, token, network, networkName, amount, currency, quotedCrypto, startedAt: value.startedAt };
}

/** Reads stored memory. Anything unreadable is dropped, so a bad entry can never show a wrong account. */
export function parseMemory(stored: string | null, now: number): BuyMemory {
  if (stored === null) return EMPTY_MEMORY;
  let value: unknown;
  try {
    value = JSON.parse(stored);
  } catch {
    return EMPTY_MEMORY;
  }
  if (!isFields(value)) return EMPTY_MEMORY;
  const orders = Array.isArray(value.orders) ? (value.orders as readonly unknown[]) : [];
  return {
    orders: orders.map(parseSavedOrder).filter((saved): saved is SavedOrder => saved !== null),
    attempt: parseAttempt(value.attempt, now),
  };
}
