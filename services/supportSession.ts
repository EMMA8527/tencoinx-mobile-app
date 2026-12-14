/**
 * The support-only sign-in of a restricted customer (D-039): what it is, what starts it and what ends it. Pure: the
 * storage, the clock, the timer and the request that signs out are passed in (services/supportDevice.ts).
 *
 * - It has its own place in storage. The full session's token is never read, written or turned into this, or this into it.
 * - It ends at its end, when the server refuses it, when the customer signs out and when they log in as usual.
 * - No PIN, no biometrics and no lock: nothing on the phone can renew it. Only a password and an emailed code start one.
 * Run: node --experimental-strip-types --test services/supportSession.test.ts
 */

/**
 * The token, in a shape that is not a string: a request that takes a full session's token cannot be given this one
 * (services/api.ts accepts it for the support requests and the sign-out alone).
 */
export interface SupportCredential {
  readonly scope: 'SUPPORT';
  readonly token: string;
}

export interface SupportSession {
  readonly credential: SupportCredential;
  /** From the password step: the code step answers without one. The customer's drafts are kept under it. */
  readonly userId: string;
  readonly firstName: string;
  /** Milliseconds since the epoch, on this phone's clock. */
  readonly endsAt: number;
}

/** `expired`: its 24 hours are over. `refused`: the server ended it earlier, for one because the account is open again. */
export type SupportEnd = 'expired' | 'refused';

export type SupportState =
  | { readonly kind: 'active'; readonly session: SupportSession }
  /** `ended` until the customer has been told. */
  | { readonly kind: 'none'; readonly ended: SupportEnd | null };

/** The server's own length. It never extends one. */
export const SUPPORT_SESSION_MS = 24 * 60 * 60_000;

type Fields = Record<string, unknown>;
const isFields = (value: unknown): value is Fields => typeof value === 'object' && value !== null && !Array.isArray(value);
const filled = (value: unknown): value is string => typeof value === 'string' && value !== '';

/**
 * The server's end on this phone's clock. A session made just now ends within 24 hours; any other answer means the
 * phone's clock is wrong, and then the 24 hours are counted from here. The server ends it on its own clock either way.
 */
export function endOnThisPhone(expiresAt: number, now: number): number {
  const left = expiresAt - now;
  return left > 0 && left <= SUPPORT_SESSION_MS ? expiresAt : now + SUPPORT_SESSION_MS;
}

/** The code step's answer. Null for anything that does not say it is a support session: a full one is never taken for it. */
export function readSupportSignIn(answer: unknown, userId: string, now: number): SupportSession | null {
  if (!isFields(answer) || answer.scope !== 'SUPPORT' || !filled(answer.accessToken) || !filled(answer.expiresAt) || userId === '') return null;
  const expiresAt = Date.parse(answer.expiresAt);
  if (Number.isNaN(expiresAt)) return null;
  return {
    credential: { scope: 'SUPPORT', token: answer.accessToken },
    userId,
    firstName: filled(answer.firstName) ? answer.firstName : '',
    endsAt: endOnThisPhone(expiresAt, now),
  };
}

/** What the phone kept. Anything that cannot be read whole is no session. */
export function parseStoredSupport(stored: string | null): SupportSession | null {
  if (stored === null) return null;
  let value: unknown;
  try {
    value = JSON.parse(stored);
  } catch {
    return null;
  }
  if (!isFields(value) || !filled(value.token) || !filled(value.userId)) return null;
  if (typeof value.endsAt !== 'number' || !Number.isFinite(value.endsAt)) return null;
  return {
    credential: { scope: 'SUPPORT', token: value.token },
    userId: value.userId,
    firstName: typeof value.firstName === 'string' ? value.firstName : '',
    endsAt: value.endsAt,
  };
}

export const serialiseSupport = ({ credential, userId, firstName, endsAt }: SupportSession): string =>
  JSON.stringify({ token: credential.token, userId, firstName, endsAt });

export interface SupportDeskDeps {
  /** One slot of the phone's secure storage, this session's alone. */
  slot: { read: () => Promise<string | null>; write: (value: string) => Promise<void>; remove: () => Promise<void> };
  now: () => number;
  /** Runs `run` once after `ms`. Returns how to cancel it. */
  schedule: (run: () => void, ms: number) => () => void;
  /** Tells the server. May reject: the phone has forgotten the token by then. */
  tellServer: (credential: SupportCredential) => Promise<unknown>;
}

export interface SupportDesk {
  getState: () => SupportState;
  subscribe: (listener: () => void) => () => void;
  /** At launch, on a phone with no full session. */
  restore: () => Promise<void>;
  /** A password and a code were right. `clearFull` forgets the full session, and runs before this one is kept. */
  start: (session: SupportSession, clearFull: () => Promise<void>) => Promise<void>;
  /** The server refused the session of a request. Ignored unless it is the one in use. */
  refused: (token: string) => void;
  /** Ends it if its time is over: when the app comes back, where timers have stood still. */
  check: () => void;
  signOut: () => Promise<void>;
  /** A full session is in use or has begun: nothing of this one stays. */
  forget: () => Promise<void>;
  /** The customer has been told that it ended. */
  endSeen: () => void;
}

/** Every operation is O(1), and one timer runs at most. Storage is written in order, so a late write cannot undo a sign-out. */
export function createSupportDesk({ slot, now, schedule, tellServer }: SupportDeskDeps): SupportDesk {
  let state: SupportState = { kind: 'none', ended: null };
  let cancelTimer: (() => void) | null = null;
  let writing: Promise<void> = Promise.resolve();
  const listeners = new Set<() => void>();

  const set = (next: SupportState) => {
    state = next;
    for (const listener of [...listeners]) listener();
  };
  const inOrder = (work: () => Promise<void>): Promise<void> => (writing = writing.then(work, work));
  const stopTimer = () => {
    cancelTimer?.();
    cancelTimer = null;
  };

  /** Memory first, so nothing can use it from here on, then the phone's storage. */
  const drop = (ended: SupportEnd | null): Promise<void> => {
    stopTimer();
    set({ kind: 'none', ended });
    return inOrder(() => slot.remove());
  };

  const check = () => {
    if (state.kind !== 'active') return;
    const left = state.session.endsAt - now();
    if (left <= 0) {
      void drop('expired');
      return;
    }
    stopTimer();
    // At most a day, also when the clock was moved back: it looks again when it fires
    cancelTimer = schedule(check, Math.min(left, SUPPORT_SESSION_MS));
  };

  const open = (session: SupportSession) => {
    // Judged first: a session that is over is never shown as open, not even for a moment
    if (session.endsAt <= now()) {
      void drop('expired');
      return;
    }
    set({ kind: 'active', session });
    check();
  };

  return {
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },

    restore: async () => {
      const stored = await slot.read();
      const session = parseStoredSupport(stored);
      // Signed in while the phone was being read: that one is newer
      if (state.kind === 'active') return;
      if (session) open(session);
      else if (stored !== null) await inOrder(() => slot.remove());
    },

    start: (session, clearFull) => {
      open(session);
      return inOrder(async () => {
        // In this order a phone that stops half-way holds one session or none, never both
        await clearFull();
        if (state.kind === 'active' && state.session === session) await slot.write(serialiseSupport(session));
      });
    },

    refused: (token) => {
      if (state.kind === 'active' && state.session.credential.token === token) void drop('refused');
    },

    check,

    signOut: async () => {
      if (state.kind !== 'active') return;
      const { credential } = state.session;
      await drop(null);
      // Not awaited: signing out never waits for the server. Unanswered, the session ends there on its own
      void tellServer(credential).catch(() => undefined);
    },

    forget: () => drop(null),

    endSeen: () => {
      if (state.kind === 'none' && state.ended !== null) set({ kind: 'none', ended: null });
    },
  };
}
