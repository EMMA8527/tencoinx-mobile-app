import { useSyncExternalStore } from 'react';
import { isCovered, type AppLockState } from '@/services/appLock';
import { appLock, isLocked } from '@/services/lockDevice';

export function useAppLock(): AppLockState {
  return useSyncExternalStore(appLock.subscribe, appLock.getState, appLock.getState);
}

export function useIsLocked(): boolean {
  return useSyncExternalStore(appLock.subscribe, isLocked, isLocked);
}

const readCovered = () => isCovered(appLock.getState());

/** True while nothing of the account may show: locked, or in the app switcher. */
export function useIsCovered(): boolean {
  return useSyncExternalStore(appLock.subscribe, readCovered, readCovered);
}
