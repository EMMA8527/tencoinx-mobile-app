import { STORAGE_KEYS } from '@/types/general';
import secureStorage from '@/utils/secureStorage';
import { api } from './api';
import push from './push';
import { createPushRegistrar } from './pushRegistrar';

/**
 * This phone's place in the customer's account: registers its push token while they are signed in and ends it when they
 * log out. A session that merely ran out keeps it: it is still their phone, and the server stops sending on its own when
 * the session does.
 */

/** `held`: the server may have this phone's token. `release`: they logged out and the token still has to be ended. */
type TokenState = 'held' | 'release';

const setState = (state: TokenState) => secureStorage.setItem(STORAGE_KEYS.PUSH_TOKEN_STATE, state);

let releasing: Promise<void> | null = null;
let onSaved: () => void = () => undefined;

const registrar = createPushRegistrar({
  read: async () => {
    // A release still running would end the token read here
    await releasing;
    if ((await push.readPermission()) !== 'on') return null;
    return push.readDeviceToken();
  },
  send: async (device) => {
    const session = await secureStorage.getItem(STORAGE_KEYS.TOKEN);
    if (!session) throw new Error('Signed out');
    // Before the request: its answer may be lost after the server saved the token
    await setState('held');
    await api.profile.registerPushToken(session, device);
  },
  onSaved: () => onSaved(),
  now: Date.now,
});

/** Ends the token and clears what is on screen. Kept for the next launch when the phone is offline. */
async function release(): Promise<void> {
  releasing ??= (async () => {
    try {
      await push.release();
      await secureStorage.removeItem(STORAGE_KEYS.PUSH_TOKEN_STATE);
    } catch {
      // `release` stays stored
    } finally {
      releasing = null;
    }
  })();
  await releasing;
}

export const pushDevice = {
  signedIn: (saved: () => void): void => {
    onSaved = saved;
    registrar.signedIn();
    void registrar.sync();
  },

  signedOut: (): void => registrar.signedOut(),

  /** At launch, when the app comes back, and when the permission was just given. */
  sync: (): void => void registrar.sync(),

  watchToken: (): (() => void) => push.onDeviceToken((device) => void registrar.tokenChanged(device)),

  /** Log out, or the account forgotten on this phone. `clearStorage` runs in between, so it cannot wipe the reminder. */
  forget: async (clearStorage: () => Promise<void>): Promise<void> => {
    registrar.signedOut();
    const held = (await secureStorage.getItem(STORAGE_KEYS.PUSH_TOKEN_STATE)) !== null;
    await clearStorage();
    if (!held) return;
    await setState('release');
    // Not awaited: logging out never waits for Google
    void release();
  },

  /** While signed out: finishes a log out that happened offline. */
  finishForgetting: async (): Promise<void> => {
    if ((await secureStorage.getItem(STORAGE_KEYS.PUSH_TOKEN_STATE)) === 'release') await release();
  },
};
