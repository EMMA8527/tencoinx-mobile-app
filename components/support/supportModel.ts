/**
 * What the support endpoints (`/api/support/tickets`, tencoinx-backend src/modules/support) send, read into the shapes the
 * screens use. Pure: nothing here touches React or the network, and nothing here knows a wallet, a balance or a profile,
 * so the same screens can run behind a support-only sign-in.
 *
 * The server sends a customer only what is listed here. Priority, assignee, notes and referrals are never in an answer
 * and are never invented by the app.
 */

export const TICKET_STATUSES = ['OPEN', 'WAITING_CUSTOMER', 'RESOLVED', 'CLOSED'] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export const TICKET_CATEGORIES = ['DEPOSIT', 'WITHDRAWAL', 'CRYPTO', 'TRADE', 'IDENTITY', 'ACCOUNT', 'FEES', 'OTHER'] as const;
export type TicketCategory = (typeof TICKET_CATEGORIES)[number];

/** The three tables a transaction can be in, as the server names them. */
export const TRANSACTION_KINDS = ['FIAT', 'CRYPTO', 'TRADE'] as const;
export type SupportTransactionKind = (typeof TRANSACTION_KINDS)[number];

// The server's own limits (support-rules.ts). The server decides; these only stop a request that cannot succeed.
export const SUBJECT_MIN = 3;
export const SUBJECT_MAX = 120;
export const MESSAGE_MAX = 4000;
/** A page of a conversation. The server's largest. */
export const MESSAGE_PAGE_SIZE = 100;
export const TICKET_PAGE_SIZE = 20;

export interface TransactionRef {
  kind: SupportTransactionKind;
  /** The server's id for it: what a new request sends. */
  id: string;
  /** What the customer knows it by. */
  reference: string;
}

export interface TicketRow {
  id: string;
  /** Short and easy to read aloud: `TKT-` and 8 characters. */
  number: string;
  subject: string;
  category: TicketCategory;
  status: TicketStatus;
  /** Milliseconds since the epoch. The list is ordered by it, latest first. */
  lastMessageAt: number;
  /** Staff answered and the customer has not read it yet. */
  unread: boolean;
}

export interface TicketHead extends TicketRow {
  createdAt: number;
  transaction: TransactionRef | null;
}

export interface TicketMessage {
  id: string;
  from: 'CUSTOMER' | 'STAFF';
  text: string;
  createdAt: number;
}

export interface TicketListPage {
  rows: TicketRow[];
  nextCursor: string | null;
  /** Rows this version of the app could not read whole. */
  dropped: number;
}

export interface ConversationPage {
  ticket: TicketHead;
  /** Oldest first. */
  messages: TicketMessage[];
  /** The cursor of the next page, or null when this was the last one. */
  nextCursor: string | null;
  dropped: number;
}

export interface WrittenMessage {
  message: TicketMessage;
  /** The request as it is now (its status moved when the customer wrote). Null when the server's row could not be read. */
  ticket: TicketRow | null;
}

/** The answer was a success, but not in a shape this app can read. A write that got it may still have gone through. */
export class UnreadableAnswerError extends Error {
  constructor(what: string) {
    super(`We couldn't read the ${what} the server sent. Pull down to try again.`);
    this.name = 'UnreadableAnswerError';
  }
}

type Fields = Record<string, unknown>;
const isFields = (value: unknown): value is Fields => typeof value === 'object' && value !== null && !Array.isArray(value);
const textOf = (value: unknown): string | null => (typeof value === 'string' && value.trim() !== '' ? value.trim() : null);
const oneOf = <T extends string>(list: readonly T[], value: unknown): T | null =>
  list.find((item) => item === value) ?? null;
const timeOf = (value: unknown): number | null => {
  const time = typeof value === 'string' ? Date.parse(value) : Number.NaN;
  return Number.isNaN(time) ? null : time;
};

/** An id in an address or a notice: the server's ids are UUIDs, so anything else is not one of ours. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isTicketId = (value: unknown): value is string => typeof value === 'string' && UUID.test(value);

// --------------------------------------------------------------------------------------------------------------------
// Reading answers
// --------------------------------------------------------------------------------------------------------------------

/** One request, or null when it lacks what it needs. An unknown category reads as "something else": it is still theirs. */
export function parseTicketRow(raw: unknown): TicketRow | null {
  if (!isFields(raw)) return null;
  const id = textOf(raw.id);
  const number = textOf(raw.number);
  const subject = textOf(raw.subject);
  const status = oneOf(TICKET_STATUSES, raw.status);
  const lastMessageAt = timeOf(raw.lastMessageAt);
  if (!id || !number || !subject || !status || lastMessageAt === null) return null;
  return {
    id,
    number,
    subject,
    category: oneOf(TICKET_CATEGORIES, raw.category) ?? 'OTHER',
    status,
    lastMessageAt,
    unread: raw.unread === true,
  };
}

function parseTransactionRef(raw: unknown): TransactionRef | null {
  if (!isFields(raw)) return null;
  const kind = oneOf(TRANSACTION_KINDS, raw.kind);
  const id = textOf(raw.id);
  const reference = textOf(raw.reference);
  return kind && id && reference ? { kind, id, reference } : null;
}

function parseMessage(raw: unknown): TicketMessage | null {
  if (!isFields(raw)) return null;
  const id = textOf(raw.id);
  const from = raw.from === 'CUSTOMER' || raw.from === 'STAFF' ? raw.from : null;
  const createdAt = timeOf(raw.createdAt);
  // Not trimmed: the customer's own line breaks and spacing are theirs. Only an empty message is dropped.
  const text = typeof raw.message === 'string' && raw.message.trim() !== '' ? raw.message : null;
  return id && from && text !== null && createdAt !== null ? { id, from, text, createdAt } : null;
}

const cursorOf = (value: unknown): string | null => textOf(value);

/** `GET /support/tickets`: `{ data: row[], nextCursor }`. */
export function parseTicketList(body: unknown): TicketListPage {
  if (!isFields(body) || !Array.isArray(body.data)) throw new UnreadableAnswerError('requests');
  const rows: TicketRow[] = [];
  for (const entry of body.data) {
    const row = parseTicketRow(entry);
    if (row) rows.push(row);
  }
  return { rows, nextCursor: cursorOf(body.nextCursor), dropped: body.data.length - rows.length };
}

/** `GET /support/tickets/unread`: `{ data: { count } }`. Null when the answer is not a count. */
export function parseUnreadCount(body: unknown): number | null {
  const data = isFields(body) ? body.data : undefined;
  const count = isFields(data) ? data.count : undefined;
  return typeof count === 'number' && Number.isInteger(count) && count >= 0 ? count : null;
}

/** `GET /support/tickets/:id` and `POST /support/tickets`: the request with one page of messages, oldest first. */
export function parseConversationPage(body: unknown): ConversationPage {
  const data = isFields(body) ? body.data : undefined;
  if (!isFields(data) || !Array.isArray(data.messages)) throw new UnreadableAnswerError('request');
  const row = parseTicketRow(data);
  const createdAt = timeOf(data.createdAt);
  if (!row || createdAt === null) throw new UnreadableAnswerError('request');
  const messages: TicketMessage[] = [];
  for (const entry of data.messages) {
    const message = parseMessage(entry);
    if (message) messages.push(message);
  }
  return {
    ticket: { ...row, createdAt, transaction: parseTransactionRef(data.transaction) },
    messages,
    nextCursor: cursorOf(isFields(body) ? body.nextCursor : null),
    dropped: data.messages.length - messages.length,
  };
}

/** `POST /support/tickets/:id/messages`: `{ data: message + ticket }`. */
export function parseWrittenMessage(body: unknown): WrittenMessage {
  const data = isFields(body) ? body.data : undefined;
  const message = parseMessage(data);
  if (!message || !isFields(data)) throw new UnreadableAnswerError('message');
  return { message, ticket: parseTicketRow(data.ticket) };
}

/** `POST /support/tickets/:id/close`: `{ data: row }`. */
export function parseClosedTicket(body: unknown): TicketRow {
  const row = parseTicketRow(isFields(body) ? body.data : undefined);
  if (!row) throw new UnreadableAnswerError('request');
  return row;
}

// --------------------------------------------------------------------------------------------------------------------
// The transaction a request is about, from a screen that opens one
// --------------------------------------------------------------------------------------------------------------------

/** The app's names for the three kinds of history, and the server's. */
const KIND_BY_HISTORY = { money: 'FIAT', crypto: 'CRYPTO', trade: 'TRADE' } as const satisfies Record<string, SupportTransactionKind>;
export type HistoryKind = keyof typeof KIND_BY_HISTORY;

export interface AboutTransactionParams {
  kind: SupportTransactionKind;
  id: string;
  reference: string;
}

/** What a transaction's detail passes to the new request: only the three kinds the server takes. */
export const aboutTransaction = (tx: { kind: HistoryKind; id: string; reference: string }): AboutTransactionParams => ({
  kind: KIND_BY_HISTORY[tx.kind],
  id: tx.id,
  reference: tx.reference,
});

const REFERENCE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,63}$/;

const first = (value: string | readonly string[] | undefined): string | undefined => (typeof value === 'string' ? value : value?.[0]);

/**
 * The transaction a route was opened with, or null. Route params are text anyone can send (a link, a push), so the
 * kind must be one of the three, the id a UUID and the reference plain: anything else is left out, not repaired.
 */
export function readAboutParams(params: {
  kind?: string | readonly string[];
  id?: string | readonly string[];
  reference?: string | readonly string[];
}): TransactionRef | null {
  const kind = oneOf(TRANSACTION_KINDS, first(params.kind));
  const id = first(params.id)?.trim().toLowerCase();
  const reference = first(params.reference)?.trim();
  if (!kind || !id || !UUID.test(id) || !reference || !REFERENCE.test(reference)) return null;
  return { kind, id, reference };
}

// --------------------------------------------------------------------------------------------------------------------
// Words
// --------------------------------------------------------------------------------------------------------------------

/** The brand as the app writes it in sentences ("TenCoinX will never ask for your password"). Staff have no names. */
export const STAFF_NAME = 'TenCoinX support';

export const CATEGORY_LABEL: Record<TicketCategory, string> = {
  DEPOSIT: 'Deposit',
  WITHDRAWAL: 'Withdrawal',
  CRYPTO: 'Crypto wallet',
  TRADE: 'Buying or selling crypto',
  IDENTITY: 'Identity verification',
  ACCOUNT: 'My account',
  FEES: 'Fees',
  OTHER: 'Something else',
};

export const CATEGORY_HINT: Record<TicketCategory, string> = {
  DEPOSIT: 'Money you added to your wallet',
  WITHDRAWAL: 'Money you took out',
  CRYPTO: 'Sending or receiving coins',
  TRADE: 'A purchase or a sale',
  IDENTITY: 'Your ID check',
  ACCOUNT: 'Sign-in, PIN, phone or email',
  FEES: 'What something cost',
  OTHER: 'Anything not listed',
};

export const TRANSACTION_KIND_LABEL: Record<SupportTransactionKind, string> = {
  FIAT: 'Wallet transaction',
  CRYPTO: 'Crypto transaction',
  TRADE: 'Crypto purchase or sale',
};
