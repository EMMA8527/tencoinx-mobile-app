/**
 * Decides when the app locks and what opens it (D-031). Pure: the clock, the timer and the storage are passed in.
 *
 * - Only `input` (the customer's own touches and typing) counts as use. Requests, polls and timers have no way in.
 * - Time in the background and time with the app closed count as idle.
 * - A time that cannot be trusted (missing, unreadable, in the future, a clock moved back) locks.
 * - While the customer works where the app cannot see touches (`hold`), time in the foreground counts as use, up to
 *   HOLD_CAP_MS per hold.
 * - The server ends a session, never the clock: `endSession` locks, and then only a new log-in opens the app.
 * Every operation is O(1), and one timer runs at most.
 * Run: node --experimental-strip-types --test services/appLock.test.ts
 */

export const IDLE_LIMIT_MS = 5 * 60_000;
/** The identity check takes a few minutes of camera and web page; a phone left on it still locks. */
export const HOLD_CAP_MS = 10 * 60_000;
/** The stored time is at most this old, so a killed app locks up to this much early, never late. */
export const SAVE_EVERY_MS = 5_000;
/** Phones correct their clock by a moment now and then. A bigger step back is a changed clock. */
export const CLOCK_SLACK_MS = 2_000;

/** `wall` is the phone's clock, which can be changed. `up` only moves forward, but may stand still while the phone sleeps. */
export interface Moment {
  wall: number;
  up: number;
}

/**
 * `off`: nobody is signed in, so there is nothing to lock.
 * `inFront`: the app is on screen and in use, not in the app switcher or behind another app.
 * `sessionEnded`: the server refused the session, so biometrics cannot open the app.
 */
export type AppLockState =
  | { status: 'off' | 'open'; inFront: boolean }
  | { status: 'locked'; inFront: boolean; sessionEnded: boolean };

export interface AppLockDeps {
  now: () => Moment;
  /** Runs `run` once after `ms`. Returns how to cancel it. */
  schedule: (run: () => void, ms: number) => () => void;
  /** Keeps the time of the last input for the next launch. Null: there is none to trust, so the next launch is locked. */
  save: (lastInputAt: number | null) => void;
}

export interface AppLock {
  getState: () => AppLockState;
  subscribe: (listener: () => void) => () => void;
  /** The app opened with a saved session. `saved` is what `save` kept. */
  restore: (saved: string | null) => void;
  /** A log-in or an unlock succeeded. */
  open: () => void;
  /** Logged out, or the account was forgotten. */
  turnOff: () => void;
  /** The customer touched the screen or typed. */
  input: () => void;
  setInFront: (inFront: boolean) => void;
  /** The server refused the session. */
  endSession: () => void;
  /** Starts a stretch of work the app cannot see. Returns how to end it. */
  hold: () => () => void;
}

/** How long ago `last` was. Infinity when the clock was moved back, which makes the answer unknowable. */
export function idleMs(last: Moment, now: Moment): number {
  const wall = now.wall - last.wall;
  return wall < -CLOCK_SLACK_MS ? Infinity : Math.max(0, wall, now.up - last.up);
}

/** The same for a time read from storage. Infinity when it is missing, unreadable or in the future. */
export function storedIdleMs(saved: string | null, wallNow: number): number {
  const at = saved === null || saved.trim() === '' ? NaN : Number(saved);
  if (!Number.isFinite(at) || at > wallNow + CLOCK_SLACK_MS) return Infinity;
  return Math.max(0, wallNow - at);
}

/** True when nothing of the account may show: locked, or open but not on screen. */
export const isCovered = (state: AppLockState): boolean =>
  state.status === 'locked' || (state.status === 'open' && !state.inFront);

const later = ({ wall, up }: Moment, ms: number): Moment => ({ wall: wall + ms, up: up + ms });

export function createAppLock({ now, schedule, save }: AppLockDeps): AppLock {
  let state: AppLockState = { status: 'off', inFront: true };
  let lastInput: Moment = now();
  let savedAt: Moment | null = null;
  const holds = new Map<symbol, Moment>();
  let cancelTimer: (() => void) | null = null;
  const listeners = new Set<() => void>();

  const set = (next: AppLockState) => {
    state = next;
    for (const listener of [...listeners]) listener();
  };

  const stopTimer = () => {
    cancelTimer?.();
    cancelTimer = null;
  };

  /** Inputs do not touch the timer: it looks again when it fires. */
  const startTimer = () => {
    stopTimer();
    if (state.status !== 'open' || !state.inFront) return;
    cancelTimer = schedule(() => {
      cancelTimer = null;
      if (!lockIfIdle()) startTimer();
    }, Math.max(1, IDLE_LIMIT_MS - idleMs(lastInput, now())));
  };

  const keep = (moment: Moment) => {
    savedAt = moment;
    save(moment.wall);
  };

  const lock = (sessionEnded: boolean) => {
    stopTimer();
    savedAt = null;
    save(null);
    set({ status: 'locked', inFront: state.inFront, sessionEnded });
  };

  /** Foreground time inside a hold counts as use, up to the cap. */
  const creditHolds = () => {
    if (state.status !== 'open' || !state.inFront) return;
    const at = now();
    for (const start of holds.values()) {
      const held = idleMs(start, at);
      // A clock moved back gives no credit; the idle check then locks
      if (held === Infinity) continue;
      const credited = held <= HOLD_CAP_MS ? at : later(start, HOLD_CAP_MS);
      if (credited.up > lastInput.up) lastInput = credited;
    }
  };

  const lockIfIdle = (): boolean => {
    if (state.status !== 'open') return false;
    creditHolds();
    if (idleMs(lastInput, now()) < IDLE_LIMIT_MS) return false;
    lock(false);
    return true;
  };

  return {
    getState: () => state,

    subscribe: (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },

    restore: (saved) => {
      if (state.status !== 'off') return;
      const at = now();
      const idle = storedIdleMs(saved, at.wall);
      if (idle >= IDLE_LIMIT_MS) {
        lock(false);
        return;
      }
      lastInput = later(at, -idle);
      set({ status: 'open', inFront: state.inFront });
      startTimer();
    },

    open: () => {
      lastInput = now();
      // Whoever just proved who they are gets the full allowance again
      for (const id of holds.keys()) holds.set(id, lastInput);
      keep(lastInput);
      set({ status: 'open', inFront: state.inFront });
      startTimer();
    },

    turnOff: () => {
      stopTimer();
      savedAt = null;
      if (state.status !== 'off') set({ status: 'off', inFront: state.inFront });
    },

    input: () => {
      // The timer can be late (the phone slept): a touch after the limit must lock, not count
      if (state.status !== 'open' || !state.inFront || lockIfIdle()) return;
      lastInput = now();
      if (savedAt === null || idleMs(savedAt, lastInput) >= SAVE_EVERY_MS) keep(lastInput);
    },

    setInFront: (inFront) => {
      if (inFront === state.inFront) return;
      if (!inFront) {
        creditHolds();
        if (state.status === 'open') keep(lastInput);
        set({ ...state, inFront });
        stopTimer();
        return;
      }
      // Judged before anything is uncovered, and before a hold could count the time away
      const idle = state.status === 'open' && idleMs(lastInput, now()) >= IDLE_LIMIT_MS;
      if (idle) {
        state = { ...state, inFront };
        lock(false);
        return;
      }
      set({ ...state, inFront });
      startTimer();
    },

    endSession: () => {
      if (state.status === 'off' || (state.status === 'locked' && state.sessionEnded)) return;
      lock(true);
    },

    hold: () => {
      const id = Symbol('hold');
      holds.set(id, now());
      return () => {
        creditHolds();
        holds.delete(id);
      };
    },
  };
}
