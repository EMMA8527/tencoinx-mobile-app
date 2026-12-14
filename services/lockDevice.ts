import { AppState } from 'react-native';
import { focusManager } from '@tanstack/react-query';
import { STORAGE_KEYS } from '@/types/general';
import secureStorage from '@/utils/secureStorage';
import { createAppLock } from './appLock';

/** This phone's lock: the rules in `appLock.ts` with the real clock, storage and app state. */

/** iOS reports `inactive` for the app switcher, where the screen is already a picture others can see. */
const isInFront = (state: string) => state !== 'background' && state !== 'inactive';

/** One write at a time, in order: a late "still in use" must not overwrite the lock that followed it. */
let writing: Promise<void> = Promise.resolve();

export const appLock = createAppLock({
  now: () => ({ wall: Date.now(), up: performance.now() }),
  schedule: (run, ms) => {
    const timer = setTimeout(run, ms);
    return () => clearTimeout(timer);
  },
  save: (lastInputAt) => {
    writing = writing
      .then(() =>
        lastInputAt === null
          ? secureStorage.removeItem(STORAGE_KEYS.LAST_INPUT_AT)
          : secureStorage.setItem(STORAGE_KEYS.LAST_INPUT_AT, String(lastInputAt)),
      )
      .catch(() => undefined);
  },
});

export const isLocked = (): boolean => appLock.getState().status === 'locked';

// Registered when the app loads, before any screen, so a screen that reacts to the return already sees the lock
appLock.setInFront(isInFront(AppState.currentState ?? 'active'));
AppState.addEventListener('change', (state) => appLock.setInFront(isInFront(state)));

// While locked nothing polls or refetches, so the server's own idle limit can run. Unlocking refetches what went stale.
appLock.subscribe(() => focusManager.setFocused(isLocked() ? false : undefined));
