/**
 * One crypto send, remembered on the phone until its outcome is known, with the key every try at it uses (B335). Pure.
 * The rules for keeping and dropping the key are in `components/attempts`. A send carries no memo: the server takes none.
 */
import type { OpenAttempt } from '../../attempts/attemptRules';
import { compareDecimals, isPlainDecimal } from './transferMath';

export interface SendDetails {
  token: string;
  /** The network's slug. */
  chain: string;
  address: string;
  amount: string;
}

export interface SendAttempt extends SendDetails, OpenAttempt {
  networkName: string;
}

/** The 0x families write one address in any mix of cases; everywhere else the case is part of the address. */
const addressId = (address: string): string => (/^0x/i.test(address) ? address.toLowerCase() : address);

/** Another coin, network, address or amount is another send, with a key of its own. */
export const isSameSend = (a: SendDetails, b: SendDetails): boolean =>
  a.token === b.token && a.chain === b.chain && addressId(a.address) === addressId(b.address) && compareDecimals(a.amount, b.amount) === 0;

/** An attempt as the phone stored it. Null when it cannot be read whole. */
export function parseSendAttempt(value: unknown): SendAttempt | null {
  if (typeof value !== 'object' || value === null) return null;
  const { key, sentAt, token, chain, networkName, address, amount } = value as Partial<Record<keyof SendAttempt, unknown>>;
  if (
    typeof key !== 'string' || typeof sentAt !== 'number' || typeof token !== 'string' || typeof chain !== 'string' ||
    typeof networkName !== 'string' || typeof address !== 'string' || typeof amount !== 'string' || !isPlainDecimal(amount)
  ) {
    return null;
  }
  return { key, sentAt, token, chain, networkName, address, amount };
}

/**
 * Says what the customer cannot see in the balance refusal: the balance shown does not leave out sends still being
 * confirmed. Everything else goes through untouched.
 */
export function describeSendError(error: Error): Error {
  return error.message === 'Insufficient balance'
    ? new Error('Insufficient balance. Part of it may be held by a send that is still being confirmed.')
    : error;
}
