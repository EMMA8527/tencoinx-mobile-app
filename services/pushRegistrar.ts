/**
 * Decides when this phone's push token is sent to the server. Pure: the phone, the server and the clock are passed in.
 *
 * - One request at a time, and none for a token the server already has in this session.
 * - A failure is silent. The next `sync` (launch or return to the app) tries again, at least RETRY_GAP_MS later.
 * - A request started for one sign-in never counts for the next one.
 * Run: node --experimental-strip-types --test services/pushRegistrar.test.ts
 */

/** `PUT /api/profile/push-notification-token`. */
export type DeviceToken = { token: string; tokenType: 'FCM' } | { token: string; tokenType: 'APNS'; apnsSandbox: boolean };

export interface PushRegistrarDeps {
  /** This phone's token, or null when notifications are not allowed (not a failure). */
  read: () => Promise<DeviceToken | null>;
  send: (device: DeviceToken) => Promise<void>;
  /** The server has the token. */
  onSaved: () => void;
  now: () => number;
}

export interface PushRegistrar {
  signedIn: () => void;
  signedOut: () => void;
  sync: () => Promise<void>;
  /** The phone was given a token. It also fires for every `read`, with the token that `read` returns. */
  tokenChanged: (device: DeviceToken) => Promise<void>;
}

export const RETRY_GAP_MS = 60_000;

export function createPushRegistrar({ read, send, onSaved, now }: PushRegistrarDeps): PushRegistrar {
  /** Goes up at every sign-in and sign-out, so late answers can be told apart. Odd: signed in. */
  let session = 0;
  let busySession: number | null = null;
  let savedToken: string | null = null;
  let triedToken: string | null = null;
  let failedAt: number | null = null;
  let waiting: DeviceToken | null = null;

  const isSignedIn = () => session % 2 === 1;

  const reset = () => {
    session += 1;
    busySession = null;
    savedToken = null;
    triedToken = null;
    failedAt = null;
    waiting = null;
  };

  const run = async (getDevice: () => Promise<DeviceToken | null>): Promise<void> => {
    const mine = session;
    busySession = mine;
    try {
      const device = await getDevice();
      if (mine !== session) return;
      if (device) {
        triedToken = device.token;
        await send(device);
        if (mine !== session) return;
        savedToken = device.token;
        failedAt = null;
        onSaved();
      }
    } catch {
      // Never logged: the error can quote the request, and the request holds the token
      if (mine === session) failedAt = now();
    }
    if (mine !== session) return;
    busySession = null;
    const next = waiting;
    waiting = null;
    if (next) await tokenChanged(next);
  };

  const sync = async (): Promise<void> => {
    if (!isSignedIn() || busySession !== null || savedToken !== null) return;
    if (failedAt !== null && now() - failedAt < RETRY_GAP_MS) return;
    await run(read);
  };

  const tokenChanged = async (device: DeviceToken): Promise<void> => {
    if (!isSignedIn()) return;
    if (busySession !== null) {
      waiting = device;
      return;
    }
    // Tried and refused just now: `sync` tries it again, not this event
    if (device.token === savedToken || device.token === triedToken) return;
    await run(() => Promise.resolve(device));
  };

  return {
    signedIn: () => {
      if (!isSignedIn()) reset();
    },
    signedOut: () => {
      if (isSignedIn()) reset();
    },
    sync,
    tokenChanged,
  };
}
