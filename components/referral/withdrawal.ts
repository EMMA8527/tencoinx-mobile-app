/**
 * Checks on a withdrawal amount before it is sent. The server decides everything again (the minimum, the balance, the
 * limits); this only keeps an obviously wrong amount from going to the PIN. Amounts are decimal strings, compared
 * without numbers. No imports: the comparison comes in as `compare` (the app's `compareAmounts`), so this runs under
 * `node --test components/referral/withdrawal.test.ts` as is.
 */

export type AmountComparator = (a: string, b: string) => -1 | 0 | 1;

export type AmountProblem =
  /** Nothing typed, or zero. Not an error to show: the Continue button just waits. */
  | { readonly kind: 'empty' }
  | { readonly kind: 'below_minimum' }
  | { readonly kind: 'above_available' };

export interface AmountBounds {
  readonly minimum: string;
  readonly available: string;
}

/** Null when the amount can be sent for a quote. */
export function amountProblem(amount: string, bounds: AmountBounds, compare: AmountComparator): AmountProblem | null {
  if (!/[1-9]/.test(amount)) return { kind: 'empty' };
  if (compare(amount, bounds.minimum) < 0) return { kind: 'below_minimum' };
  if (compare(amount, bounds.available) > 0) return { kind: 'above_available' };
  return null;
}
