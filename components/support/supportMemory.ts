/**
 * What the phone keeps for the support screens, per customer: the request being written, the answer being typed in each
 * conversation, and the messages that left without a clear answer (with the key each one carries). None of it is money,
 * so it uses the plain storage the app already has, but it is the customer's words: it is kept under their own id, and
 * never read for another. Pure: the storage is passed in. Message text is never logged.
 */
import { MESSAGE_MAX, SUBJECT_MAX, TICKET_CATEGORIES, TRANSACTION_KINDS, type TransactionRef } from './supportModel';
import type { Outgoing, RequestDetails, RequestDraft } from './ticketRules';

export interface PlainStorage {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
}

export interface SupportMemory {
  request: RequestDraft | null;
  /** The text typed in each conversation and not sent, by request id. */
  replies: Readonly<Record<string, string>>;
  /** Messages with no clear answer, by request id, oldest first. */
  unsent: Readonly<Record<string, readonly Outgoing[]>>;
}

export const EMPTY_MEMORY: SupportMemory = { request: null, replies: {}, unsent: {} };

/** A phone has room for a few drafts, not a history: the oldest are dropped past these. */
export const MAX_REPLY_DRAFTS = 20;
export const MAX_UNSENT_PER_REQUEST = 10;

/** One slot per customer. A draft is never found under another customer's id. */
export const memorySlot = (userId: string): string => `tcx_support_${userId}`;

type Fields = Record<string, unknown>;
const isFields = (value: unknown): value is Fields => typeof value === 'object' && value !== null && !Array.isArray(value);
const oneOf = <T extends string>(list: readonly T[], value: unknown): T | null => list.find((item) => item === value) ?? null;

function readTransaction(value: unknown): TransactionRef | null {
  if (!isFields(value)) return null;
  const kind = oneOf(TRANSACTION_KINDS, value.kind);
  return kind && typeof value.id === 'string' && typeof value.reference === 'string' ? { kind, id: value.id, reference: value.reference } : null;
}

function readDetails(value: unknown): RequestDetails | null {
  if (!isFields(value)) return null;
  const category = oneOf(TICKET_CATEGORIES, value.category);
  if (!category || typeof value.subject !== 'string' || typeof value.message !== 'string') return null;
  return { category, subject: value.subject, message: value.message, transaction: readTransaction(value.transaction) };
}

function readRequest(value: unknown): RequestDraft | null {
  if (!isFields(value) || typeof value.subject !== 'string' || typeof value.message !== 'string') return null;
  const sent = isFields(value.sent) ? readDetails(value.sent.details) : null;
  return {
    category: oneOf(TICKET_CATEGORIES, value.category),
    subject: value.subject.slice(0, SUBJECT_MAX),
    message: value.message.slice(0, MESSAGE_MAX),
    transaction: readTransaction(value.transaction),
    sent: sent && isFields(value.sent) && typeof value.sent.key === 'string' ? { key: value.sent.key, details: sent } : null,
  };
}

function readOutgoing(value: unknown): Outgoing | null {
  if (!isFields(value)) return null;
  const { key, text, at, problem, maybeSent } = value;
  if (typeof key !== 'string' || typeof text !== 'string' || typeof at !== 'number' || typeof maybeSent !== 'boolean') return null;
  return { key, text, at, problem: typeof problem === 'string' ? problem : null, maybeSent };
}

/** What was stored, or nothing. Anything that cannot be read whole is left out: a bad entry never loses the others. */
export function parseMemory(stored: string | null): SupportMemory {
  if (stored === null) return EMPTY_MEMORY;
  let value: unknown;
  try {
    value = JSON.parse(stored);
  } catch {
    return EMPTY_MEMORY;
  }
  if (!isFields(value)) return EMPTY_MEMORY;

  const replies: Record<string, string> = {};
  if (isFields(value.replies)) {
    for (const [id, text] of Object.entries(value.replies)) if (typeof text === 'string' && text !== '') replies[id] = text.slice(0, MESSAGE_MAX);
  }
  const unsent: Record<string, readonly Outgoing[]> = {};
  if (isFields(value.unsent)) {
    for (const [id, list] of Object.entries(value.unsent)) {
      const items = Array.isArray(list) ? list.flatMap((entry: unknown) => readOutgoing(entry) ?? []) : [];
      if (items.length > 0) unsent[id] = items.slice(-MAX_UNSENT_PER_REQUEST);
    }
  }
  return { request: readRequest(value.request), replies, unsent };
}

/** Sets or, for empty text, removes the unsent answer of one conversation. The newest drafts are kept. */
export function withReply(memory: SupportMemory, ticketId: string, text: string): SupportMemory {
  const { [ticketId]: _old, ...rest } = memory.replies;
  if (text === '') return _old === undefined ? memory : { ...memory, replies: rest };
  // Re-inserted last, so object order is by recency and the cut drops the least recent
  const ids = Object.keys(rest).slice(-(MAX_REPLY_DRAFTS - 1));
  const replies: Record<string, string> = {};
  for (const id of ids) replies[id] = rest[id];
  replies[ticketId] = text;
  return { ...memory, replies };
}

export function withRequest(memory: SupportMemory, request: RequestDraft | null): SupportMemory {
  return { ...memory, request };
}

export function withUnsent(memory: SupportMemory, ticketId: string, list: readonly Outgoing[]): SupportMemory {
  const { [ticketId]: _old, ...rest } = memory.unsent;
  return { ...memory, unsent: list.length === 0 ? rest : { ...rest, [ticketId]: list.slice(-MAX_UNSENT_PER_REQUEST) } };
}

const isEmpty = (memory: SupportMemory): boolean =>
  memory.request === null && Object.keys(memory.replies).length === 0 && Object.keys(memory.unsent).length === 0;

export interface SupportStore {
  load: (userId: string) => Promise<SupportMemory>;
  /**
   * Applies `next` to what is stored now, not to a screen's copy, and resolves once it is kept. Changes to one customer's
   * slot run one after another, so the request form and a conversation cannot lose each other's drafts. Rejects when the
   * phone could not read or keep it.
   */
  change: (userId: string, next: (memory: SupportMemory) => SupportMemory) => Promise<SupportMemory>;
}

export function createSupportStore(storage: PlainStorage): SupportStore {
  const queues = new Map<string, Promise<unknown>>();

  const load: SupportStore['load'] = async (userId) => parseMemory(await storage.getItem(memorySlot(userId)));

  const change: SupportStore['change'] = (userId, next) => {
    const slot = memorySlot(userId);
    const run = async (): Promise<SupportMemory> => {
      const before = parseMemory(await storage.getItem(slot));
      const after = next(before);
      if (after === before) return before;
      if (isEmpty(after)) await storage.removeItem(slot);
      else await storage.setItem(slot, JSON.stringify(after));
      return after;
    };
    const result = (queues.get(slot) ?? Promise.resolve()).then(run, run);
    queues.set(slot, result);
    return result;
  };

  return { load, change };
}
