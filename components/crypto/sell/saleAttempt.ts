/**
 * One try at a sale, remembered on the phone until its outcome is known. Pure.
 *
 * The server records at most one sale per idempotency key and answers a repeat as it answered the first. So a sale whose
 * answer was lost keeps its key, its details and its place here, across leaving the screen and restarting the app, and
 * "Try again" can never sell twice. No PIN is kept.
 */
import { requestOutcome } from '../../ui/requestError';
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

export interface SaleAttempt extends SaleDetails {
  key: string;
  /** The customer's sales before this one was sent: a matching one that is not here is this one. */
  knownReferences: string[];
  /** Sent, with no clear answer. Set before the request leaves, so a closed app counts as "no answer". */
  uncertain: boolean;
  /** When the last try without an answer was sent. */
  sentAt: number;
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

// The server's own texts. It names few refusals with a code (FINDINGS B240), so these are matched by their start.
/** This key's sale was recorded and then failed (`replaySale`). */
const ENDED = 'This sale did not go through';
/** Priced below `minFiatAmount`, refused before anything moved (`sellCrypto`). */
const PRICE_MOVED = 'The price moved';

/**
 * Answers that say nothing about an earlier try: those given before the server looks the key up (session and PIN,
 * feature and device checks, the withdrawal slot), and a 503. Only a 503 marked NOTHING_DONE is read as a refusal, and
 * that mark speaks of its own request alone.
 */
const SILENT_STATUSES: ReadonlySet<number> = new Set([401, 403, 422, 429, 503]);

/** After this long an earlier request cannot still be running on the server. */
const EARLIER_TRY_IS_OVER_MS = 5 * 60_000;

export type SaleFailure =
  /** It may have gone through. */
  | { kind: 'unknown' }
  /** `forget`: no sale exists or can still appear under this key, so the next one gets a new key. */
  | { kind: 'refused'; message: string; priceMoved: boolean; forget: boolean };

function statusOf(error: Error): number | null {
  return 'status' in error && typeof error.status === 'number' ? error.status : null;
}

/** What a failed `POST /crypto/sell` means. `unansweredSince` is when an earlier try with this key got no answer. */
export function readSaleFailure(error: unknown, unansweredSince: number | null, now: number): SaleFailure {
  if (!(error instanceof Error) || requestOutcome(error) === 'unknown') return { kind: 'unknown' };
  const status = statusOf(error);
  const ended = error.message.startsWith(ENDED);
  const spokeOfThisSale = status !== null && !SILENT_STATUSES.has(status);
  return {
    kind: 'refused',
    message: ended ? "That sale didn't go through and nothing was paid out. Close this to start a new one." : error.message,
    priceMoved: error.message.startsWith(PRICE_MOVED),
    forget: unansweredSince === null || ended || (spokeOfThisSale && now - unansweredSince > EARLIER_TRY_IS_OVER_MS),
  };
}

type Fields = Record<string, unknown>;
const isFields = (value: unknown): value is Fields => typeof value === 'object' && value !== null;

/** The attempt stored on the phone. Null when there is none, or when it cannot be read whole. */
export function parseAttempt(stored: string | null): SaleAttempt | null {
  if (stored === null) return null;
  let value: unknown;
  try {
    value = JSON.parse(stored);
  } catch {
    return null;
  }
  if (!isFields(value)) return null;
  const { key, token, network, networkName, amount, minFiatAmount, payoutAccountId, payoutLabel } = value;
  const { knownReferences, uncertain, sentAt } = value;
  if (
    typeof key !== 'string' || typeof token !== 'string' || typeof network !== 'string' ||
    typeof networkName !== 'string' || typeof amount !== 'string' || typeof minFiatAmount !== 'string' ||
    typeof payoutAccountId !== 'string' || typeof payoutLabel !== 'string' || typeof uncertain !== 'boolean' ||
    typeof sentAt !== 'number' || !Array.isArray(knownReferences) || !isPlainDecimal(amount)
  ) {
    return null;
  }
  return {
    key, token, network, networkName, amount, minFiatAmount, payoutAccountId, payoutLabel, uncertain, sentAt,
    knownReferences: knownReferences.filter((reference): reference is string => typeof reference === 'string'),
  };
}
