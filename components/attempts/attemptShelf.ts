/**
 * Where the phone keeps its unanswered money requests, and the one way to send through it. Pure: the storage is passed
 * in. No PIN is ever part of an attempt.
 */
import { readAttemptFailure, type OpenAttempt } from './attemptRules';

export interface AttemptStorage {
  /** Both reject when the phone cannot read or keep the value; neither may fall back to memory. */
  getItemOrThrow: (key: string) => Promise<string | null>;
  setItemOrThrow: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
}

export interface AttemptShelf<T extends OpenAttempt> {
  /**
   * Applies `next` to what is stored and resolves once the result is stored. Changes to a slot run one after another
   * on what the phone holds, never on a screen's copy, so two screens cannot lose each other's attempts. Rejects when
   * the phone could not read or store it, or when `next` throws; what was open before then stays open.
   */
  change: (slot: string, next: (attempts: readonly T[]) => readonly T[]) => Promise<readonly T[]>;
  listen: (slot: string, listener: (attempts: readonly T[]) => void) => () => void;
}

/** A list, or the single attempt that Sell stored before there was one. Entries that cannot be read whole are left out. */
function parseStored<T>(stored: string | null, parse: (value: unknown) => T | null): readonly T[] {
  if (stored === null) return [];
  let value: unknown;
  try {
    value = JSON.parse(stored);
  } catch {
    return [];
  }
  return (Array.isArray(value) ? value : [value]).flatMap((entry: unknown) => parse(entry) ?? []);
}

export function createShelf<T extends OpenAttempt>(storage: AttemptStorage, parse: (value: unknown) => T | null): AttemptShelf<T> {
  const queues = new Map<string, Promise<unknown>>();
  const listeners = new Map<string, Set<(attempts: readonly T[]) => void>>();
  /** What was open before a write failed. The iOS keychain deletes the old value before it adds the new one. */
  const unsaved = new Map<string, readonly T[]>();

  const write = async (slot: string, attempts: readonly T[]): Promise<void> => {
    if (attempts.length === 0) await storage.removeItem(slot);
    else await storage.setItemOrThrow(slot, JSON.stringify(attempts));
    unsaved.delete(slot);
  };

  const change: AttemptShelf<T>['change'] = (slot, next) => {
    const run = async (): Promise<readonly T[]> => {
      const before = unsaved.get(slot) ?? parseStored(await storage.getItemOrThrow(slot), parse);
      const after = next(before);
      if (after !== before) {
        try {
          await write(slot, after);
        } catch (error) {
          unsaved.set(slot, before);
          await write(slot, before).catch(() => undefined);
          throw error;
        }
      }
      listeners.get(slot)?.forEach((listener) => listener(after));
      return after;
    };
    const result = (queues.get(slot) ?? Promise.resolve()).then(run, run);
    queues.set(slot, result);
    return result;
  };

  const listen: AttemptShelf<T>['listen'] = (slot, listener) => {
    const all = listeners.get(slot) ?? new Set();
    listeners.set(slot, all.add(listener));
    return () => {
      all.delete(listener);
    };
  };

  return { change, listen };
}

export type AttemptResult<T, R> =
  /** `repeated`: an earlier try got no answer, so this may be the server repeating what it said then. */
  | { kind: 'accepted'; answer: R; repeated: boolean }
  | { kind: 'unknown'; attempt: T }
  /** `settled`: nothing exists under this key. Otherwise an earlier try may still have gone through. */
  | { kind: 'refused'; attempt: T; error: Error; ended: boolean; settled: boolean };

export interface AttemptRequest<T extends OpenAttempt, R> {
  shelf: AttemptShelf<T>;
  slot: string;
  /** What is being sent: "send", "withdrawal". */
  noun: string;
  /** With a fresh key. Used only when no open one is the `same`. */
  fresh: T;
  same: (open: T, fresh: T) => boolean;
  /** Only repeats the open attempt with this key, and starts nothing when it has been settled since. */
  repeatOf?: string;
  send: (attempt: T) => Promise<R>;
  now: () => number;
}

/**
 * Sends one movement, under one key however often it is called. The attempt is stored before the request leaves, so an
 * app closed at any point after that still holds the key. Throws, with words for the customer and nothing sent, when
 * it cannot be stored.
 */
export async function sendAttempt<T extends OpenAttempt, R>(request: AttemptRequest<T, R>): Promise<AttemptResult<T, R>> {
  const { shelf, slot, noun, fresh, same, repeatOf, send, now } = request;
  let attempt = fresh;
  let unansweredSince: number | null = null;
  let over = false;

  const storing = shelf.change(slot, (open) => {
    const prior = open.find((item) => (repeatOf === undefined ? same(item, fresh) : item.key === repeatOf));
    if (!prior) {
      over = repeatOf !== undefined;
      attempt = { ...fresh, sentAt: now() };
      return over ? open : [...open, attempt];
    }
    unansweredSince = prior.sentAt;
    // Its own moment marks this try as the latest one, even if the clock was set back
    attempt = { ...prior, sentAt: Math.max(now(), prior.sentAt + 1) };
    return open.map((item) => (item === prior ? attempt : item));
  });
  await storing.catch(() => {
    throw new Error(`Nothing was sent: this phone couldn't save the ${noun}. Free some space and try again.`);
  });
  if (over) throw new Error(`That ${noun} has ended. Close this to start a new one.`);

  const { key, sentAt: startedAt } = attempt;
  const isThisTry = (item: T) => item.key === key && item.sentAt === startedAt;
  // A result that cannot be stored leaves the attempt open: it is then asked about again, never sent twice
  const store = (next: (open: readonly T[]) => readonly T[]) => shelf.change(slot, next).catch((): null => null);

  try {
    const answer = await send(attempt);
    await store((open) => open.filter((item) => item.key !== key));
    return { kind: 'accepted', answer, repeated: unansweredSince !== null };
  } catch (error) {
    const failure = readAttemptFailure(error, unansweredSince, now());
    if (failure.kind === 'unknown' || !(error instanceof Error)) {
      const failedAt = now();
      await store((open) => open.map((item) => (item.key === key ? { ...item, sentAt: Math.max(item.sentAt, failedAt) } : item)));
      return { kind: 'unknown', attempt };
    }
    // Another try with this key has left since: this refusal says nothing about that one, so both stay open
    const stillOpen = await store((open) => {
      if (!open.some(isThisTry)) return open;
      if (failure.forget) return open.filter((item) => item.key !== key);
      const since = unansweredSince ?? startedAt;
      return open.map((item) => (isThisTry(item) ? { ...item, sentAt: since } : item));
    });
    const settled = failure.forget && stillOpen !== null && !stillOpen.some((item) => item.key === key);
    return { kind: 'refused', attempt, error, ended: failure.ended, settled };
  }
}
