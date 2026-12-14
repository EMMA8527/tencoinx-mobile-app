import { AppState } from 'react-native';
import { STORAGE_KEYS } from '@/types/general';
import secureStorage from '@/utils/secureStorage';
import { api, limitToSupport } from './api';
import { createSupportDesk } from './supportSession';

/** This phone's support-only sign-in: the rules in `supportSession.ts` with the real storage, clock and server. */
export const supportDesk = createSupportDesk({
  slot: {
    read: () => secureStorage.getItem(STORAGE_KEYS.SUPPORT_SESSION),
    write: (value) => secureStorage.setItem(STORAGE_KEYS.SUPPORT_SESSION, value),
    remove: () => secureStorage.removeItem(STORAGE_KEYS.SUPPORT_SESSION),
  },
  now: Date.now,
  schedule: (run, ms) => {
    const timer = setTimeout(run, ms);
    return () => clearTimeout(timer);
  },
  tellServer: (credential) => api.user.logout(credential),
});

// Registered when the app loads, before any screen: from the moment the state changes no other request can leave
supportDesk.subscribe(() => limitToSupport(supportDesk.getState().kind === 'active'));

AppState.addEventListener('change', (state) => {
  if (state === 'active') supportDesk.check();
});
