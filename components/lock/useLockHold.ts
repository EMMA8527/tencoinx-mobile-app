import { useEffect } from 'react';
import { appLock } from '@/services/lockDevice';

/**
 * While `active`, the customer is busy where the app cannot see their touches (a web page, the camera), so time with the
 * app in the foreground counts as use, for HOLD_CAP_MS at most. Time in another app still counts as idle.
 */
export function useLockHold(active: boolean): void {
  useEffect(() => (active ? appLock.hold() : undefined), [active]);
}
