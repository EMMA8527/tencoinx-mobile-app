/**
 * The list: one row per transaction, and the rows grouped by day. Pure.
 * Rows say what the server said (its title, its signed money figure); the app adds only the time of day, in the
 * device's time zone, and the status word from `status.ts`.
 */
import { clockTime, dayKey, dayLabel, formatFiat, formatSignedCrypto, type TimeOptions } from './format';
import { cryptoStatusView, moneyStatusView, tradeStatusView } from './status';
import type { StatusTone, Tx } from './types';

/** `exchange`: a trade swaps one asset for another, so it takes neither the credit nor the debit look. */
export type RowDirection = 'in' | 'out' | 'exchange';

export interface RowModel {
  /** Unique across kinds and pages. */
  key: string;
  reference: string;
  direction: RowDirection;
  title: string;
  /** Time of day: the day is the group's heading. */
  time: string;
  /** Signed and with its currency. */
  amount: string;
  status: { label: string; tone: StatusTone };
}

export function toRowModel(tx: Tx, time: TimeOptions = {}): RowModel {
  const clock = clockTime(tx.createdAt, time);
  switch (tx.kind) {
    case 'money': {
      const status = moneyStatusView(tx.status, tx.type);
      return {
        key: `${tx.kind}:${tx.id}`,
        reference: tx.reference,
        direction: tx.direction === 'credit' ? 'in' : 'out',
        title: tx.title,
        time: tx.takenBack === null ? clock : `${clock} · Taken back ${formatFiat(tx.takenBack, tx.symbol)}`,
        amount: tx.formattedAmount,
        status: { label: status.label, tone: status.tone },
      };
    }
    case 'crypto': {
      const status = cryptoStatusView(tx.status, tx.type);
      return {
        key: `${tx.kind}:${tx.id}`,
        reference: tx.reference,
        direction: tx.direction === 'credit' ? 'in' : 'out',
        title: tx.title,
        time: clock,
        amount: formatSignedCrypto(tx.direction, tx.amount, tx.tokenSymbol),
        status: { label: status.label, tone: status.tone },
      };
    }
    case 'trade': {
      const status = tradeStatusView(tx);
      return {
        key: `${tx.kind}:${tx.id}`,
        reference: tx.reference,
        direction: 'exchange',
        title: tx.title,
        time: clock,
        // The coins the trade is about: gained on a buy, given up on a sale
        amount: formatSignedCrypto(tx.side === 'buy' ? 'credit' : 'debit', tx.cryptoAmount, tx.cryptoCurrency),
        status: { label: status.label, tone: status.tone },
      };
    }
    default: {
      const unreachable: never = tx;
      throw new Error(`Unhandled transaction ${String(unreachable)}`);
    }
  }
}

/** Pages put together, a transaction once. New activity shifts page boundaries between requests, so a row can come twice. O(n). */
export function mergePages<T extends Tx>(pages: readonly { items: readonly T[] }[]): T[] {
  const seen = new Set<string>();
  const merged: T[] = [];
  for (const page of pages) {
    for (const item of page.items) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      merged.push(item);
    }
  }
  return merged;
}

export interface DayGroup {
  /** "2026-12-14", or "unknown". */
  key: string;
  /** "Today", "Yesterday", "Mon 14 Dec". */
  label: string;
  rows: RowModel[];
}

/** Rows under their day, days newest first as the server sent them. One pass over the rows; one formatter call per day. O(n). */
export function groupByDay(txs: readonly Tx[], now: Date, time: TimeOptions = {}): DayGroup[] {
  const groups = new Map<string, DayGroup>();
  for (const tx of txs) {
    const key = dayKey(tx.createdAt, time) ?? 'unknown';
    let group = groups.get(key);
    if (!group) {
      group = { key, label: dayLabel(tx.createdAt, now, time), rows: [] };
      groups.set(key, group);
    }
    group.rows.push(toRowModel(tx, time));
  }
  return [...groups.values()];
}
