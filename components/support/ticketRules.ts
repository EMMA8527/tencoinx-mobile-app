/**
 * The rules of the support screens, apart from how they look. Pure: the clock, the key maker and every answer are passed
 * in, so each rule can be tested on its own.
 */
import { requestOutcome } from '../ui/requestError';
import {
  MESSAGE_MAX,
  SUBJECT_MAX,
  SUBJECT_MIN,
  UnreadableAnswerError,
  type TicketCategory,
  type TicketListPage,
  type TicketMessage,
  type TicketStatus,
  type TransactionRef,
} from './supportModel';

// --------------------------------------------------------------------------------------------------------------------
// Status
// --------------------------------------------------------------------------------------------------------------------

export type StatusTone = 'success' | 'warning' | 'danger' | 'neutral';

/** The word and tone for a status. "Waiting for you" is the one that asks something of the customer. */
export function statusView(status: TicketStatus): { label: string; tone: StatusTone } {
  switch (status) {
    case 'OPEN':
      return { label: 'With support', tone: 'neutral' };
    case 'WAITING_CUSTOMER':
      return { label: 'Waiting for you', tone: 'warning' };
    case 'RESOLVED':
      return { label: 'Resolved', tone: 'success' };
    case 'CLOSED':
      return { label: 'Closed', tone: 'neutral' };
  }
}

/**
 * `write`: the composer. `reopens`: the composer, with a note that writing again reopens a resolved request.
 * `closed`: no composer; the server answers 409 to a message in a closed request, and a later question is a new request.
 */
export type ComposerMode = 'write' | 'reopens' | 'closed';

export function composerMode(status: TicketStatus): ComposerMode {
  switch (status) {
    case 'OPEN':
    case 'WAITING_CUSTOMER':
      return 'write';
    case 'RESOLVED':
      return 'reopens';
    case 'CLOSED':
      return 'closed';
  }
}

// --------------------------------------------------------------------------------------------------------------------
// Messages
// --------------------------------------------------------------------------------------------------------------------

const isInOrder = (messages: readonly TicketMessage[]): boolean =>
  messages.every((message, index) => index === 0 || messages[index - 1].createdAt <= message.createdAt);

/**
 * Adds the messages not yet known, once each. The server's order is by time, so a late answer lands where it belongs even
 * when the customer's own message was added first. Returns `known` itself when nothing is new, so a refresh that changes
 * nothing changes nothing on screen. O(n + m), plus a stable sort only when something arrived out of order.
 */
export function mergeMessages(known: readonly TicketMessage[], incoming: readonly TicketMessage[]): readonly TicketMessage[] {
  const seen = new Set(known.map(({ id }) => id));
  const added = incoming.filter(({ id }) => {
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
  if (added.length === 0) return known;
  const all = [...known, ...added];
  return isInOrder(all) ? all : all.sort((a, b) => a.createdAt - b.createdAt);
}

/** Answers that came in since `seenIds`, for the one line a screen reader is told. */
export function newFromStaff(seenIds: ReadonlySet<string>, messages: readonly TicketMessage[]): TicketMessage[] {
  return messages.filter((message) => message.from === 'STAFF' && !seenIds.has(message.id));
}

// --------------------------------------------------------------------------------------------------------------------
// How often to look
// --------------------------------------------------------------------------------------------------------------------

const CHECK_MS = 15_000;
const SLOW_CHECK_MS = 30_000;
const SLOWEST_CHECK_MS = 60_000;
/** Fifteen seconds is quick enough for a conversation, and for two minutes of nothing it stays that. */
const QUIET_BEFORE_SLOWING = 8;
const QUIET_BEFORE_SLOWEST = 40;
const LONGEST_WAIT_AFTER_FAILURE_MS = 120_000;

/**
 * Milliseconds until the next look at an open conversation, or false to stop. A closed request never changes. The pace
 * slows as nothing happens (`quietChecks`: looks since the last change) and backs off after failures, so a phone that is
 * offline or a server that is struggling is not asked more often. The caller asks nothing while the screen is out of
 * view, the app is in the background or the app is locked.
 */
export function nextCheckMs({ status, quietChecks, failures }: { status: TicketStatus; quietChecks: number; failures: number }): number | false {
  if (status === 'CLOSED') return false;
  const base = quietChecks < QUIET_BEFORE_SLOWING ? CHECK_MS : quietChecks < QUIET_BEFORE_SLOWEST ? SLOW_CHECK_MS : SLOWEST_CHECK_MS;
  return failures === 0 ? base : Math.min(LONGEST_WAIT_AFTER_FAILURE_MS, base * 2 ** failures);
}

// --------------------------------------------------------------------------------------------------------------------
// Reading clears "unread"
// --------------------------------------------------------------------------------------------------------------------

/**
 * Opening a request marks it read on the server. The list and the count are told at once, so going back does not show
 * an answer as unread until the next look. Returns the same page when the request is not in it or was already read.
 */
export function listAfterReading(page: TicketListPage, id: string): TicketListPage {
  if (!page.rows.some((row) => row.id === id && row.unread)) return page;
  return { ...page, rows: page.rows.map((row) => (row.id === id ? { ...row, unread: false } : row)) };
}

/** One fewer unread answer, never below zero; unchanged when the count is not known. */
export const countAfterReading = (count: number | null): number | null => (count === null ? null : Math.max(0, count - 1));

// --------------------------------------------------------------------------------------------------------------------
// A new request
// --------------------------------------------------------------------------------------------------------------------

export interface RequestDetails {
  category: TicketCategory;
  subject: string;
  message: string;
  transaction: TransactionRef | null;
}

/** What is on the form. `sent`: the key of the last try and the details it carried. */
export interface RequestDraft {
  category: TicketCategory | null;
  subject: string;
  message: string;
  transaction: TransactionRef | null;
  sent: { key: string; details: RequestDetails } | null;
}

export const EMPTY_REQUEST: RequestDraft = { category: null, subject: '', message: '', transaction: null, sent: null };

export interface RequestErrors {
  category?: string;
  subject?: string;
  message?: string;
}

/** What the server would refuse for these fields, said first. Lengths are of the trimmed text, as the server counts them. */
export function validateRequest({ category, subject, message }: Pick<RequestDraft, 'category' | 'subject' | 'message'>): RequestErrors {
  const errors: RequestErrors = {};
  const title = subject.trim();
  if (category === null) errors.category = 'Choose what this is about.';
  if (title.length === 0) errors.subject = 'Add a subject. A few words is enough.';
  else if (title.length < SUBJECT_MIN) errors.subject = `Make the subject at least ${SUBJECT_MIN} characters.`;
  else if (title.length > SUBJECT_MAX) errors.subject = `Keep the subject to ${SUBJECT_MAX} characters or fewer.`;
  const body = message.trim();
  if (body.length === 0) errors.message = 'Tell us what happened.';
  else if (body.length > MESSAGE_MAX) errors.message = `Shorten the message to ${MESSAGE_MAX.toLocaleString('en-US')} characters or fewer.`;
  return errors;
}

/** The fields as they are sent: trimmed, with the category chosen. Null while the fields are not valid. */
export function requestDetails(draft: RequestDraft): RequestDetails | null {
  if (draft.category === null || Object.keys(validateRequest(draft)).length > 0) return null;
  return { category: draft.category, subject: draft.subject.trim(), message: draft.message.trim(), transaction: draft.transaction };
}

export const sameDetails = (a: RequestDetails, b: RequestDetails): boolean =>
  a.category === b.category &&
  a.subject === b.subject &&
  a.message === b.message &&
  a.transaction?.id === b.transaction?.id &&
  a.transaction?.kind === b.transaction?.kind;

/**
 * The key for this try. The server answers a repeated key with the request the first try made, so a try whose answer was
 * lost must carry the same key again; other details are another request and get a new one. Made when the form is first
 * sent, kept in the draft so even an app that was closed in between asks the same way.
 */
export function keyForRequest(draft: RequestDraft, details: RequestDetails, makeKey: () => string): string {
  return draft.sent && sameDetails(draft.sent.details, details) ? draft.sent.key : makeKey();
}

/**
 * The form to start from: the draft kept on the phone, unless the customer arrived from a transaction other than the
 * one the draft was about. Words typed for one payment are not carried to another.
 */
export function startRequest(stored: RequestDraft | null, about: TransactionRef | null): RequestDraft {
  if (stored === null) return { ...EMPTY_REQUEST, transaction: about };
  if (about !== null && stored.transaction?.id !== about.id) return { ...EMPTY_REQUEST, transaction: about };
  return stored;
}

// --------------------------------------------------------------------------------------------------------------------
// A message on its way
// --------------------------------------------------------------------------------------------------------------------

/**
 * A message the customer sent that the server has not confirmed. It keeps its key through every try, so a lost answer can
 * never post the words twice.
 */
export interface Outgoing {
  key: string;
  text: string;
  /** When it was sent, in milliseconds. */
  at: number;
  /** The server's own words when it refused. Null when no answer came. */
  problem: string | null;
  /** No clear answer came, so it may be in the conversation already. */
  maybeSent: boolean;
}

/** A new message: always a new key. Only a try again of this very message reuses it. */
export function addOutgoing(list: readonly Outgoing[], text: string, makeKey: () => string, now: number): readonly Outgoing[] {
  return [...list, { key: makeKey(), text, at: now, problem: null, maybeSent: true }];
}

export const removeOutgoing = (list: readonly Outgoing[], key: string): readonly Outgoing[] => list.filter((item) => item.key !== key);

export type SendOutcome =
  /** No answer, or one that could not be read: it may have been written. */
  | { kind: 'unknown' }
  /** The server answered and refused, in its own words. Nothing was written under this key. */
  | { kind: 'refused'; message: string; status: number | null };

/** 409 for a closed request or five open ones, 429 for the limits, 422 for bad text: all refusals with words to show. */
export function sendOutcome(error: unknown): SendOutcome {
  if (error instanceof UnreadableAnswerError) return { kind: 'unknown' };
  if (!(error instanceof Error) || requestOutcome(error) === 'unknown') return { kind: 'unknown' };
  const status = 'status' in error && typeof error.status === 'number' ? error.status : null;
  return { kind: 'refused', message: error.message.trim() || 'The server refused this.', status };
}

export function failOutgoing(list: readonly Outgoing[], key: string, outcome: SendOutcome): readonly Outgoing[] {
  return list.map((item) =>
    item.key === key
      ? outcome.kind === 'unknown'
        ? { ...item, problem: null, maybeSent: true }
        : { ...item, problem: outcome.message, maybeSent: false }
      : item,
  );
}

/** A try again leaves again, so it may be written once more: until it is answered it is "maybe sent" again. */
export const retryOutgoing = (list: readonly Outgoing[], key: string): readonly Outgoing[] =>
  list.map((item) => (item.key === key ? { ...item, problem: null, maybeSent: true } : item));

/** The server answers 404 to a request that is not the customer's, and to one that does not exist: the same words for both. */
export const isNotFoundError = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && 'status' in error && error.status === 404;
