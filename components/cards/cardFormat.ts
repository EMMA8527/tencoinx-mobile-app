import { formatFiatAmount } from '@/utils/portfolio';
import type { CardKind, Money } from './types';

const SYMBOLS: Readonly<Record<string, string>> = { USD: '$', NGN: '₦' };

/** "1250" with USD gives "$1,250.00". Built from the decimal string, never a float. Null when the string is not a number. */
export function formatMoney(money: Money): string | null {
  return formatFiatAmount(money.amount, SYMBOLS[money.currency] ?? `${money.currency} `);
}

/** A limit as the design shows it: "$2,000" when there are no cents, "$2,000.50" when there are. */
export function formatLimit(money: Money): string | null {
  const formatted = formatMoney(money);
  return formatted === null ? null : formatted.replace(/\.00$/, '');
}

/** Money for a list row: "+$15.00" in, "-$12.50" out. Null when the amount is not a number. */
export function formatSignedMoney(direction: 'in' | 'out', money: Money): string | null {
  const formatted = formatMoney(money);
  return formatted === null ? null : `${direction === 'in' ? '+' : '-'}${formatted}`;
}

/** "14 Dec" for a date, "14 Dec, 2:12 PM" with the time. Empty for a date that cannot be read. */
export function formatWhen(iso: string, withTime = false): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const day = date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  if (!withTime) return day;
  const time = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return `${day}, ${time}`;
}

/** "Visa physical card": the network and the kind, for a request row. */
export function requestTitle(network: string, kind: CardKind): string {
  return `${network} ${kind === 'virtual' ? 'virtual' : 'physical'} card`;
}
