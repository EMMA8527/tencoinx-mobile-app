/**
 * What the notifications list shows, built from what `GET /api/profile/notifications` returns.
 *
 * The server sends the latest 50, newest first, as `{ id, type, title, body, read, metaData, createdAt }`. `metaData`
 * is `{ event, reference, ... }` for money notifications (tencoinx-backend notification-content.ts) and a few
 * KYC keys for identity results (dojah.service.ts). Nothing in this file touches React or the network.
 */

import { isTicketId } from '../support/supportModel';

export type NotificationKind = 'moneyIn' | 'moneyOut' | 'trade' | 'identity' | 'support' | 'general';

/** Where tapping a notification goes. Every path is a route of this app that exists today. */
export type NotificationTarget =
  | { pathname: '/transaction/transactions'; params: { category: 'fiat' | 'crypto' | 'trade' } }
  | { pathname: '/kyc-verification/verification'; params?: undefined }
  /** `id` is the request's, and only ever one that looks like one of ours. */
  | { pathname: '/support/request'; params: { id: string } };

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  /** Milliseconds since the epoch. */
  createdAt: number;
  /** What the server says. The server has no way to change it yet, so the phone keeps its own record as well. */
  serverRead: boolean;
  kind: NotificationKind;
  target: NotificationTarget | null;
}

export interface NotificationDay<T extends NotificationItem = NotificationItem> {
  /** Local calendar day, `2026-12-14`. */
  key: string;
  /** "Today", "Yesterday" or "Tue 8 Dec". */
  label: string;
  items: T[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** A staff reply: `metaData { event, reference: <request number>, ticketId }` (notification-content.ts supportReplyContent). */
const SUPPORT_EVENT = 'support.replied';
const FIAT_EVENT = /^(deposit|withdraw|send|receive)\./;
const CRYPTO_MOVE_EVENT = /^crypto\.(deposit|withdraw)\./;
const TRADE_EVENT = /^crypto\.(buy|sell)\./;
/** Keys the identity-verification notifications carry (`dojah.service.ts` recordOutcome). */
const IDENTITY_KEYS = ['kycLevel', 'underReviewAt', 'failedAt'] as const;

/** What the notification is about, read from its `event`, and where it should open. Unknown shapes get no target. */
export function describeNotification(metaData: Record<string, unknown> | null): {
  kind: NotificationKind;
  target: NotificationTarget | null;
} {
  const event = metaData && typeof metaData.event === 'string' ? metaData.event : '';

  if (event === SUPPORT_EVENT) {
    // Without a usable id the notice still reads as a support notice, and opens nothing
    const ticketId = metaData?.ticketId;
    return { kind: 'support', target: isTicketId(ticketId) ? { pathname: '/support/request', params: { id: ticketId } } : null };
  }
  if (FIAT_EVENT.test(event)) {
    const incoming = event.startsWith('deposit.') || event.startsWith('receive.');
    return { kind: incoming ? 'moneyIn' : 'moneyOut', target: { pathname: '/transaction/transactions', params: { category: 'fiat' } } };
  }
  if (CRYPTO_MOVE_EVENT.test(event)) {
    return {
      kind: event.startsWith('crypto.deposit.') ? 'moneyIn' : 'moneyOut',
      target: { pathname: '/transaction/transactions', params: { category: 'crypto' } },
    };
  }
  if (TRADE_EVENT.test(event)) {
    return { kind: 'trade', target: { pathname: '/transaction/transactions', params: { category: 'trade' } } };
  }
  if (metaData && IDENTITY_KEYS.some((key) => key in metaData)) {
    return { kind: 'identity', target: { pathname: '/kyc-verification/verification' } };
  }
  return { kind: 'general', target: null };
}

/**
 * Turns the response into list items and drops anything that is not a notification: a row with no id, no title or an
 * unreadable date would show wrong text or break the grouping. Newest first. O(n log n), n is at most 50.
 */
export function parseNotifications(raw: unknown): NotificationItem[] {
  if (!Array.isArray(raw)) return [];
  const items: NotificationItem[] = [];
  for (const entry of raw) {
    if (!isRecord(entry)) continue;
    const { id, title, body, read, metaData, createdAt } = entry;
    if (typeof id !== 'string' || id.length === 0) continue;
    if (typeof title !== 'string' || title.trim().length === 0) continue;
    const time = typeof createdAt === 'string' ? Date.parse(createdAt) : Number.NaN;
    if (Number.isNaN(time)) continue;
    const { kind, target } = describeNotification(isRecord(metaData) ? metaData : null);
    items.push({
      id,
      title: title.trim(),
      body: typeof body === 'string' ? body.trim() : '',
      createdAt: time,
      serverRead: read === true,
      kind,
      target,
    });
  }
  return items.sort((a, b) => b.createdAt - a.createdAt);
}

/** `2026-12-14` in the phone's own time zone: a notification belongs to the day the customer lived it. */
export function dayKey(time: number): string {
  const date = new Date(time);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** "Today", "Yesterday" or "Tue 8 Dec". */
export function dayLabel(time: number, now: number): string {
  const key = dayKey(time);
  if (key === dayKey(now)) return 'Today';
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (key === dayKey(yesterday.getTime())) return 'Yesterday';
  const date = new Date(time);
  const sameYear = date.getFullYear() === new Date(now).getFullYear();
  return date.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

/** Groups items already sorted newest first into local days, keeping their order. One pass. */
export function groupByDay<T extends NotificationItem>(items: readonly T[], now: number): NotificationDay<T>[] {
  const days: NotificationDay<T>[] = [];
  for (const item of items) {
    const key = dayKey(item.createdAt);
    const last = days[days.length - 1];
    if (last && last.key === key) {
      last.items.push(item);
    } else {
      days.push({ key, label: dayLabel(item.createdAt, now), items: [item] });
    }
  }
  return days;
}

/** "14:32", the time of day inside a day group. */
export function timeOfDay(time: number): string {
  return new Date(time).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

/** How many read ids the phone keeps: the server lists 50, so more than that can never match. */
export const READ_IDS_LIMIT = 200;

/** Adds ids to the remembered set and keeps only the newest `READ_IDS_LIMIT`. Returns the same array when nothing is new. */
export function rememberRead(known: readonly string[], ids: readonly string[]): readonly string[] {
  const seen = new Set(known);
  const added = ids.filter((id) => !seen.has(id));
  if (added.length === 0) return known;
  return [...known, ...added].slice(-READ_IDS_LIMIT);
}

/** Reads the stored list back; anything that is not a list of strings is treated as empty. */
export function parseReadIds(stored: string | null): readonly string[] {
  if (!stored) return [];
  try {
    const value: unknown = JSON.parse(stored);
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string').slice(-READ_IDS_LIMIT) : [];
  } catch {
    return [];
  }
}
