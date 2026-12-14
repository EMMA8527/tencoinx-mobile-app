/**
 * One transfer to a member, remembered on the phone until its outcome is known, with the key every try at it uses.
 * Pure. The rules for keeping and dropping the key are in `components/attempts`. The PIN is never part of it.
 */
import { UnansweredError, type OpenAttempt } from '../../attempts/attemptRules';

export interface SendDetails {
  receiverId: string;
  /** As shown before paying, masked by the server. */
  recipientName: string;
  recipientUsername: string | null;
  /** With two decimals: "5000.00". */
  amount: string;
  currencySymbol: string;
  note: string;
}

export interface SendAttempt extends SendDetails, OpenAttempt {}

/** Another person, amount or note is another transfer, with a key of its own. */
export const isSameTransfer = (a: SendDetails, b: SendDetails): boolean =>
  a.receiverId === b.receiverId && a.amount === b.amount && a.note === b.note;

const KEY = /^[A-Za-z0-9_-]{8,128}$/;
const AMOUNT = /^\d+(?:\.\d+)?$/;

/** An attempt as the phone stored it. Null when it cannot be read whole. */
export function parseTransferAttempt(value: unknown): SendAttempt | null {
  if (typeof value !== 'object' || value === null) return null;
  const { key, sentAt, receiverId, recipientName, recipientUsername, amount, currencySymbol, note } = value as Partial<
    Record<keyof SendAttempt, unknown>
  >;
  if (
    typeof key !== 'string' || !KEY.test(key) || typeof sentAt !== 'number' || typeof receiverId !== 'string' || receiverId === '' ||
    typeof recipientName !== 'string' || (recipientUsername !== null && typeof recipientUsername !== 'string') ||
    typeof amount !== 'string' || !AMOUNT.test(amount) || typeof currencySymbol !== 'string' || typeof note !== 'string'
  ) {
    return null;
  }
  return { key, sentAt, receiverId, recipientName, recipientUsername, amount, currencySymbol, note };
}

/** Settles as `request` does, or rejects as unanswered after `ms`. The request itself goes on. */
export function withTimeout<T>(request: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new UnansweredError()), ms);
    request.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}
