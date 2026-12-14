/**
 * The send amount's rules, on decimal strings only. The server decides in the end (its per-country maximum and the daily
 * and monthly limits are not sent to the app); these checks catch early what the app already knows.
 */

/** `compareAmounts` from components/ui/amountText.ts, passed in so this file stays free of imports and runs in node:test. */
export type CompareAmounts = (a: string, b: string) => -1 | 0 | 1;

export interface SendLimits {
  /** Decimal strings from the server; null when not known. */
  min: string | null;
  max: string | null;
  balance: string | null;
}

export type AmountProblem = 'empty' | 'below-min' | 'above-max' | 'above-balance';

const DECIMAL = /^\d+(\.\d+)?$/;

/** A server limit (a JSON number) or balance (a string) as a decimal string; null when missing, infinite or not plain. */
export function toDecimalString(value: unknown): string | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const text = String(value).trim();
  return DECIMAL.test(text) ? text : null;
}

/** The first rule the amount breaks, the one the person can act on first. Null when it can be sent for review. */
export function amountProblem(amount: string, limits: SendLimits, compare: CompareAmounts): AmountProblem | null {
  if (!DECIMAL.test(amount) || compare(amount, '0') <= 0) return 'empty';
  if (limits.balance !== null && compare(amount, limits.balance) > 0) return 'above-balance';
  if (limits.max !== null && compare(amount, limits.max) > 0) return 'above-max';
  if (limits.min !== null && compare(amount, limits.min) < 0) return 'below-min';
  return null;
}

/** What "Max" fills in: the balance, capped by the most one transfer can carry. Null when there is nothing to send. */
export function maxSendable(limits: SendLimits, compare: CompareAmounts): string | null {
  const { balance, max } = limits;
  if (balance === null || compare(balance, '0') <= 0) return null;
  return max !== null && compare(balance, max) > 0 ? max : balance;
}

/** "5000.5" is "5000.50": two decimals for display and for the wire. Never rounds; extra decimals are left for the server to refuse. */
export function withTwoDecimals(amount: string): string {
  const [integer = '0', decimals = ''] = amount.split('.');
  return `${integer === '' ? '0' : integer}.${decimals.padEnd(2, '0')}`;
}
