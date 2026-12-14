/**
 * A crypto sale as the server reports it, and what the customer reads about it. Pure.
 *
 * How a sale works (backend `crypto-sale.ts`): the crypto leaves the customer's wallet for the payout partner, which
 * pays the customer's own bank account. The TENCOINX fiat wallet is never credited. No one documents how long a payout
 * takes, so nothing here promises a time.
 */
import { compareDecimals, isPlainDecimal } from '../transfer/transferMath';

type Fields = Record<string, unknown>;

const isFields = (value: unknown): value is Fields => typeof value === 'object' && value !== null && !Array.isArray(value);
const textOf = (value: unknown): string | null => (typeof value === 'string' && value.trim() !== '' ? value.trim() : null);
const decimalOf = (value: unknown): string | null => {
  const text = textOf(value);
  return text !== null && isPlainDecimal(text) ? text : null;
};

// ---------------------------------------------------------------------------------------------------------------------
// The sale
// ---------------------------------------------------------------------------------------------------------------------

/** `CryptoSaleState` on the server. */
const SALE_STATES = [
  'SENDING',
  'CRYPTO_SENT',
  'QUIDAX_RECEIVED',
  'NEEDS_ATTENTION',
  'PAID_OUT',
  'FAILED',
  'REFUNDED',
] as const;

/** `UNKNOWN`: a state this version of the app does not know. It is never read as failed or as paid. */
export type SaleState = (typeof SALE_STATES)[number] | 'UNKNOWN';

export function readSaleState(value: unknown): SaleState {
  return SALE_STATES.find((state) => state === value) ?? 'UNKNOWN';
}

export interface Sale {
  reference: string;
  state: SaleState;
  symbol: string;
  network: string | null;
  /** What the payout partner receives. */
  cryptoAmount: string;
  /** What left the wallet: the amount and the network fee. */
  sendAmount: string | null;
  networkFee: string | null;
  fiatAmount: string | null;
  fiatCurrency: string | null;
  /** "GTBank ******6789": the server has already masked the number. */
  paidTo: string | null;
  /** A person on our side is looking at it. */
  needsReview: boolean;
  createdAt: string | null;
}

function readPaidTo(value: unknown): string | null {
  if (!isFields(value)) return null;
  const number = isFields(value.metadata) ? textOf(value.metadata.account_number) : null;
  // Only the last digits, whatever was sent
  const last4 = number === null ? null : `•• ${number.slice(-4)}`;
  return [textOf(value.bank_name), last4].filter((part) => part !== null).join(' ') || null;
}

/** Reads a sale from `POST /crypto/sell`, `GET /crypto/sell/:reference` or a row of `GET /crypto/trade-transactions`. */
export function readSale(value: unknown): Sale | null {
  if (!isFields(value)) return null;
  const reference = textOf(value.reference);
  const symbol = textOf(value.cryptoCurrency);
  const cryptoAmount = decimalOf(value.cryptoAmount);
  if (!reference || !symbol || !cryptoAmount) return null;
  return {
    reference,
    symbol,
    cryptoAmount,
    state: readSaleState(value.saleState),
    network: textOf(value.cryptoNetwork),
    sendAmount: decimalOf(value.sendAmount),
    networkFee: decimalOf(value.networkFee),
    fiatAmount: decimalOf(value.fiatAmount),
    fiatCurrency: textOf(value.fiatCurrency),
    paidTo: readPaidTo(value.bankInfo),
    needsReview: value.needsReview === true,
    createdAt: textOf(value.createdAt),
  };
}

/** The sales in `GET /crypto/trade-transactions`. Throws when the list cannot be read: "none" would be a wrong answer. */
export function readSales(answer: unknown): Sale[] {
  const items = isFields(answer) ? answer.items : undefined;
  if (!Array.isArray(items)) throw new Error('Your sales could not be read. Try again.');
  return items.flatMap((row) => readSale(isFields(row) ? { ...row, cryptoNetwork: row.network } : row) ?? []);
}

// ---------------------------------------------------------------------------------------------------------------------
// What the customer reads
// ---------------------------------------------------------------------------------------------------------------------

export interface SaleStep {
  title: string;
  description?: string;
  state: 'done' | 'current' | 'waiting';
}

export interface SaleView {
  /** `pending` for everything the server has not called finished. */
  status: 'success' | 'pending' | 'failed';
  title: string;
  body: string;
  /** Null when the order of events is not known. */
  steps: SaleStep[] | null;
  /** The server will not move it again by itself, so the screen stops asking. */
  settled: boolean;
}

/** `current` is the step under way: 0 sending, 1 waiting to be received, 2 being paid, 3 all done. */
function stepsAt(current: 0 | 1 | 2 | 3, symbol: string, note?: string): SaleStep[] {
  const titles = [`${symbol} sent from your wallet`, 'Received by our payout partner', 'Paid to your bank account'];
  return titles.map((title, index) => ({
    title,
    state: index < current ? 'done' : index === current ? 'current' : 'waiting',
    ...(index === current && note ? { description: note } : {}),
  }));
}

export function describeSale({ state, symbol, needsReview }: Pick<Sale, 'state' | 'symbol' | 'needsReview'>): SaleView {
  const followUp = "We'll send you a notification when this changes.";
  switch (state) {
    case 'SENDING':
      return {
        status: 'pending',
        title: needsReview ? 'Your sale is being checked' : `Sending your ${symbol}`,
        body: `Your ${symbol} is on its way to our payout partner. ${followUp}`,
        steps: stepsAt(0, symbol, 'Waiting for the network'),
        settled: false,
      };
    case 'CRYPTO_SENT':
      return {
        status: 'pending',
        title: needsReview ? 'Your sale is being checked' : `${symbol} sent`,
        body: `Your ${symbol} has left your wallet. Your bank is paid once our payout partner receives it. ${followUp}`,
        steps: stepsAt(1, symbol, 'Waiting for them to confirm it'),
        settled: false,
      };
    case 'QUIDAX_RECEIVED':
      return {
        status: 'pending',
        title: needsReview ? 'Your sale is being checked' : 'Your payout is on its way',
        body: `Our payout partner has your ${symbol} and is paying your bank account. ${followUp}`,
        steps: stepsAt(2, symbol, 'The time depends on your bank'),
        settled: false,
      };
    case 'NEEDS_ATTENTION':
      return {
        status: 'pending',
        title: 'Your sale is being checked',
        body: `Our payout partner has paused this sale to check it, and our team is following it up. You don't need to do anything. ${followUp}`,
        steps: null,
        settled: false,
      };
    case 'PAID_OUT':
      return {
        status: 'success',
        title: 'Paid to your bank',
        body: 'Our payout partner has paid your bank account. Your bank may take a little longer to show it.',
        steps: stepsAt(3, symbol),
        settled: true,
      };
    case 'FAILED':
      return {
        status: 'failed',
        title: "Your sale didn't go through",
        body: `Your bank was not paid for this sale. Any ${symbol} that left your wallet will be returned to it. If you don't see it, contact support with the reference below.`,
        steps: null,
        settled: true,
      };
    case 'REFUNDED':
      return {
        status: 'failed',
        title: 'Your sale was refunded',
        body: `Your bank was not paid for this sale. Your ${symbol} is being returned to your wallet.`,
        steps: null,
        settled: true,
      };
    case 'UNKNOWN':
      return {
        status: 'pending',
        title: 'Your sale is being checked',
        body: `We can't show where this sale stands right now. It is saved in your transactions. ${followUp}`,
        steps: null,
        settled: false,
      };
    default: {
      const unreachable: never = state;
      throw new Error(`Unhandled sale state ${String(unreachable)}`);
    }
  }
}

const QUICK_CHECKS = 12;

/** When to ask about a sale again: often at first, then less. False once it is settled. */
export function nextCheckMs(state: SaleState | undefined, checks: number): number | false {
  if (state !== undefined && describeSale({ state, symbol: '', needsReview: false }).settled) return false;
  return checks < QUICK_CHECKS ? 10_000 : 30_000;
}

// ---------------------------------------------------------------------------------------------------------------------
// The quote
// ---------------------------------------------------------------------------------------------------------------------

export interface SellQuote {
  cryptoAmount: string;
  /** The payout, before the price moves. */
  fiatAmount: string;
  fiatCurrency: string;
  /** Sent back with the sale: if it would pay less, the server refuses it before anything moves. */
  minFiatAmount: string;
  /** "1.5" */
  tolerancePercent: string | null;
}

/** `GET /crypto/trade-quote?action=sell`. Null when a figure is missing, or when it prices another amount. */
export function readSellQuote(value: unknown, amount: string): SellQuote | null {
  if (!isFields(value)) return null;
  const cryptoAmount = decimalOf(value.cryptoAmountExact);
  const fiatAmount = decimalOf(value.fiatAmountExact);
  const fiatCurrency = textOf(value.fiatCurrency);
  const minFiatAmount = decimalOf(value.minFiatAmount);
  if (!cryptoAmount || !fiatAmount || !fiatCurrency || !minFiatAmount) return null;
  if (compareDecimals(cryptoAmount, amount) !== 0) return null;
  return { cryptoAmount, fiatAmount, fiatCurrency, minFiatAmount, tolerancePercent: decimalOf(value.priceTolerancePercent) };
}

/** The server's refusal when no trade route is open for the customer's country (`TRADE_NOT_AVAILABLE`). */
export const isCountryRefusal = (error: unknown): boolean =>
  error instanceof Error && error.message.startsWith('Selling crypto is not available in your country');
