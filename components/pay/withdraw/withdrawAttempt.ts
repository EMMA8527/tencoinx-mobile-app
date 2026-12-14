/**
 * One naira withdrawal, remembered on the phone until its outcome is known, with the key every try at it uses (B335).
 * Pure. The rules for keeping and dropping the key are in `components/attempts`.
 */
import type { OpenAttempt } from '../../attempts/attemptRules';

export interface WithdrawDetails {
  /** As approved: "5000.00". */
  amount: string;
  accountId: string;
  /** "GTBank •• 4821" */
  accountLabel: string;
  fee: string;
  total: string;
  feePercent: number;
  currencySymbol: string;
}

export interface WithdrawAttempt extends WithdrawDetails, OpenAttempt {}

/** Another amount or account is another withdrawal, with a key of its own. Amounts always carry two decimals. */
export const isSameWithdrawal = (a: WithdrawDetails, b: WithdrawDetails): boolean => a.amount === b.amount && a.accountId === b.accountId;

const AMOUNT = /^\d+(?:\.\d+)?$/;

/** An attempt as the phone stored it. Null when it cannot be read whole. */
export function parseWithdrawAttempt(value: unknown): WithdrawAttempt | null {
  if (typeof value !== 'object' || value === null) return null;
  const { key, sentAt, amount, accountId, accountLabel, fee, total, feePercent, currencySymbol } = value as Partial<
    Record<keyof WithdrawAttempt, unknown>
  >;
  if (
    typeof key !== 'string' || typeof sentAt !== 'number' || typeof amount !== 'string' || !AMOUNT.test(amount) ||
    typeof accountId !== 'string' || typeof accountLabel !== 'string' || typeof fee !== 'string' || typeof total !== 'string' ||
    typeof feePercent !== 'number' || typeof currencySymbol !== 'string'
  ) {
    return null;
  }
  return { key, sentAt, amount, accountId, accountLabel, fee, total, feePercent, currencySymbol };
}

/**
 * Refusals the customer fixes on the PIN pad itself: a wrong PIN, the lockout, a check still running. A 403 never is
 * one: it is a hold on the account, and the one after a PIN reset names the PIN too.
 */
export function isPinRefusal(message: string, status?: number): boolean {
  if (status === 403) return false;
  return /\bPIN\b/.test(message) || /previous request to finish/i.test(message);
}
