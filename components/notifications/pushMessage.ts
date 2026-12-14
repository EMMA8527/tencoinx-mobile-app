/**
 * Reads a push notification. What arrives on the phone is untrusted text: only an `event` the server is known to send
 * (tencoinx-backend src/services/notification/notification.event.ts) leads anywhere, and it leads to the screen the
 * notifications list opens for it. A route, a link or anything else in the payload is never used. Pure.
 * Run: node --experimental-strip-types --import ./components/transaction/register-ts-imports.mjs --test components/notifications/pushMessage.test.ts
 */
import { isTicketId } from '../support/supportModel';
import { describeNotification, type NotificationTarget } from './notificationModel';

const PUSH_EVENTS = [
  'deposit.credited',
  'withdraw.initiated',
  'withdraw.completed',
  'withdraw.failed',
  // The bank paid a withdrawal after we had returned the money, so the amount was taken back (B318)
  'withdraw.recovered',
  'send.completed',
  'receive.completed',
  'crypto.deposit.credited',
  'crypto.withdraw.initiated',
  'crypto.withdraw.completed',
  'crypto.withdraw.failed',
  'crypto.buy.initiated',
  'crypto.buy.processing',
  'crypto.buy.completed',
  'crypto.buy.cancelled',
  'crypto.buy.failed',
  'crypto.sell.initiated',
  'crypto.sell.processing',
  'crypto.sell.completed',
  'crypto.sell.failed',
  'crypto.sell.refunded',
  'crypto.sell.resumed',
  'crypto.sell.failed_after_resume',
  'support.replied',
] as const;

export type PushEvent = (typeof PUSH_EVENTS)[number];

const KNOWN_EVENTS: ReadonlySet<string> = new Set(PUSH_EVENTS);
const isPushEvent = (value: unknown): value is PushEvent => typeof value === 'string' && KNOWN_EVENTS.has(value);

export interface PushMessage {
  /** The phone's own id for the notification. */
  id: string;
  title: string;
  body: string;
  /** Null for a notification this version of the app does not know. */
  event: PushEvent | null;
  /** The support request a reply belongs to. Null unless it looks like one of ours. */
  ticketId: string | null;
}

export interface RawPush {
  id: string;
  title: unknown;
  body: unknown;
  /** Where the server's `data` may be: Android and iOS hand it over in different places. */
  sources: readonly unknown[];
}

/** Longer than any text the server writes; the toast shows two lines anyway. */
const TEXT_LIMIT = 200;

function textOf(value: unknown): string {
  if (typeof value !== 'string') return '';
  const text = value.replace(/\s+/g, ' ').trim();
  return text.length > TEXT_LIMIT ? `${text.slice(0, TEXT_LIMIT - 1).trimEnd()}…` : text;
}

export function readPush({ id, title, body, sources }: RawPush): PushMessage {
  let event: PushEvent | null = null;
  let ticketId: string | null = null;
  for (const source of sources) {
    if (typeof source !== 'object' || source === null || !('event' in source)) continue;
    if (isPushEvent(source.event)) {
      event = source.event;
      if ('ticketId' in source && isTicketId(source.ticketId)) ticketId = source.ticketId;
      break;
    }
  }
  return { id, title: textOf(title), body: textOf(body), event, ticketId };
}

/** The screen a tap opens, or null: the app just opens where it was. */
export function pushTarget({ event, ticketId }: Pick<PushMessage, 'event' | 'ticketId'>): NotificationTarget | null {
  return event === null ? null : describeNotification({ event, ticketId }).target;
}

/**
 * Where a tap leads in a support-only sign-in: to a request, or nowhere. Its other screens are closed to that session.
 */
export function supportOnlyTarget(target: NotificationTarget | null): NotificationTarget | null {
  return target?.pathname === '/support/request' ? target : null;
}

/**
 * What to say while the app is open, or null to stay quiet. "Initiated" repeats what the customer's own screen has
 * just told them.
 */
export function foregroundText({ event, title, body }: PushMessage): string | null {
  if (event?.endsWith('.initiated')) return null;
  return body || title || null;
}

/** Lists that hold the balances and transactions an event changes, as query key prefixes. */
export function staleQueries(event: PushEvent | null): readonly (readonly string[])[] {
  const always = [
    ['api', 'get-notification'],
    ['api', 'overview'],
  ];
  if (event === null) return always;
  // A reply to a request moves no money: only the requests and the notice are out of date
  if (event === 'support.replied') return [['api', 'get-notification'], ['api', 'support']];
  if (!event.startsWith('crypto.')) return [...always, ['api', 'pay-transactions']];
  const crypto = [...always, ['api', 'crypto-transactions'], ['api', 'withdrawable-assets-query']];
  if (event.startsWith('crypto.buy.')) return [...crypto, ['api', 'trade-transactions'], ['api', 'buy-orders-pending']];
  // A finished sale also pays into the fiat wallet
  if (event.startsWith('crypto.sell.')) return [...crypto, ['api', 'trade-transactions'], ['api', 'pay-transactions']];
  return crypto;
}
