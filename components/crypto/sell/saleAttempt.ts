/**
 * One try at a sale, remembered on the phone until its outcome is known. Pure.
 *
 * The server records at most one sale per idempotency key and answers a repeat as it answered the first. So a sale whose
 * answer was lost keeps its key, its details and its place here, across leaving the screen and restarting the app, and
 * "Try again" can never sell twice. No PIN is kept.
 */
import type { OpenAttempt } from '../../attempts/attemptRules';
import { compareDecimals, isPlainDecimal } from '../transfer/transferMath';
import type { Sale } from './sale';

export interface SaleDetails {
  token: string;
  /** The network's slug (B96). */
  network: string;
  networkName: string;
  amount: string;
  minFiatAmount: string;
  payoutAccountId: string;
  /** "GTBank •• 4821" */
  payoutLabel: string;
}

export interface SaleAttempt extends SaleDetails, OpenAttempt {
  /** The customer's sales before this one was sent: a matching one that is not here is this one. */
  knownReferences: string[];
}

/** The server compares these on a repeat; a different sale under the same key is refused (409). */
export const isSameSale = (a: SaleDetails, b: SaleDetails): boolean =>
  a.token === b.token && a.network === b.network && compareDecimals(a.amount, b.amount) === 0 && a.payoutAccountId === b.payoutAccountId;

/** The sale this attempt made, if the server's list has it. O(sales). */
export function findAttemptedSale(sales: readonly Sale[], attempt: SaleAttempt): Sale | null {
  const known = new Set(attempt.knownReferences);
  return (
    sales.find(
      (sale) =>
        !known.has(sale.reference) &&
        sale.symbol.toUpperCase() === attempt.token.toUpperCase() &&
        sale.network?.toLowerCase() === attempt.network.toLowerCase() &&
        compareDecimals(sale.cryptoAmount, attempt.amount) === 0,
    ) ?? null
  );
}

/** The server's words for a price below `minFiatAmount`, refused before anything moved (`sellCrypto`). */
export const isPriceMoved = (message: string): boolean => message.startsWith('The price moved');

type Fields = Record<string, unknown>;
const isFields = (value: unknown): value is Fields => typeof value === 'object' && value !== null;

/** An attempt as the phone stored it. Null when it cannot be read whole. */
export function parseAttempt(value: unknown): SaleAttempt | null {
  if (!isFields(value)) return null;
  const { key, token, network, networkName, amount, minFiatAmount, payoutAccountId, payoutLabel } = value;
  const { knownReferences, sentAt } = value;
  if (
    typeof key !== 'string' || typeof token !== 'string' || typeof network !== 'string' ||
    typeof networkName !== 'string' || typeof amount !== 'string' || typeof minFiatAmount !== 'string' ||
    typeof payoutAccountId !== 'string' || typeof payoutLabel !== 'string' || typeof sentAt !== 'number' ||
    !Array.isArray(knownReferences) || !isPlainDecimal(amount)
  ) {
    return null;
  }
  return {
    key, token, network, networkName, amount, minFiatAmount, payoutAccountId, payoutLabel, sentAt,
    knownReferences: knownReferences.filter((reference): reference is string => typeof reference === 'string'),
  };
}
