import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import { showToast } from '@/components/ui/Toast';
import { requestErrorText } from '@/components/ui/requestError';

/**
 * The switches the server has for notifications, and the one each controls (tencoinx-backend, PUT /profile/notification).
 * The server stores two more, `emailNotificationEnable` and `loginNotificationEnable`, but nothing there reads them
 * (notification-delivery.service.ts only checks these two), so the app does not offer them.
 */
export const NOTIFICATION_SWITCHES = [
  {
    key: 'pushNotificationEnable',
    title: 'Push notifications',
    description: 'Send alerts to this phone when something happens in your account.',
  },
  {
    key: 'transactionNotificationEnable',
    title: 'Transaction updates',
    description: "Deposits, withdrawals, transfers and trades. When this is off they don't appear in your notifications either.",
  },
] as const;

export type NotificationSwitchKey = (typeof NOTIFICATION_SWITCHES)[number]['key'];

export interface NotificationSwitches {
  /** `null` while the profile has not loaded: nothing is shown as on or off yet. */
  values: Record<NotificationSwitchKey, boolean> | null;
  /** Switches whose change is being saved. */
  busy: ReadonlySet<NotificationSwitchKey>;
  change: (key: NotificationSwitchKey, next: boolean) => void;
}

function titleOf(key: NotificationSwitchKey): string {
  return NOTIFICATION_SWITCHES.find((entry) => entry.key === key)?.title ?? key;
}

/**
 * Saves each switch on its own the moment it changes. The switch shows the new value while the request runs; if it
 * fails, the switch goes back and a toast says so, and tapping the toast tries again. After either result the profile
 * is read again, so what is shown is what the server holds, even when a reply was lost on the way.
 */
export function useNotificationSwitches(): NotificationSwitches {
  const { userProfile, getToken, refreshUserProfile } = useAuth();
  const [optimistic, setOptimistic] = useState<Partial<Record<NotificationSwitchKey, boolean>>>({});
  const [busy, setBusy] = useState<ReadonlySet<NotificationSwitchKey>>(new Set());
  // State lags a fast double tap by a render; the ref does not
  const inFlight = useRef(new Set<NotificationSwitchKey>());

  // A newer profile is the server's word: drop every saved value kept on screen, except one still being sent
  useEffect(() => {
    setOptimistic((current) => {
      const keep = Object.entries(current).filter(([key]) => inFlight.current.has(key as NotificationSwitchKey));
      return keep.length === Object.keys(current).length ? current : Object.fromEntries(keep);
    });
  }, [userProfile]);

  const profile = userProfile?.profile;
  const values = profile
    ? {
        pushNotificationEnable: optimistic.pushNotificationEnable ?? profile.pushNotificationEnable,
        transactionNotificationEnable: optimistic.transactionNotificationEnable ?? profile.transactionNotificationEnable,
      }
    : null;

  const changeRef = useRef<(key: NotificationSwitchKey, next: boolean) => void>(() => undefined);

  const change = useCallback(
    (key: NotificationSwitchKey, next: boolean) => {
      if (inFlight.current.has(key)) return;
      inFlight.current.add(key);
      setBusy(new Set(inFlight.current));
      setOptimistic((current) => ({ ...current, [key]: next }));

      const finish = (keepValue: boolean) => {
        inFlight.current.delete(key);
        setBusy(new Set(inFlight.current));
        if (keepValue) return;
        setOptimistic((current) => {
          const rest = { ...current };
          delete rest[key];
          return rest;
        });
      };

      void (async () => {
        try {
          const token = await getToken();
          if (!token) throw new Error('Sign in again to change this.');
          await api.profile.updateNotification(token, { [key]: next });
          const fresh = await refreshUserProfile();
          // Saved, but the profile could not be read back: keep showing what was saved until the next profile arrives
          finish(fresh === null);
        } catch (failure) {
          // The reply may have been lost after the server saved it: read the profile again before showing the value
          await refreshUserProfile();
          finish(false);
          showToast(`${requestErrorText(failure, `Couldn't change ${titleOf(key).toLowerCase()}.`)} Tap to try again.`, {
            tone: 'error',
            onPress: () => changeRef.current(key, next),
          });
        }
      })();
    },
    [getToken, refreshUserProfile],
  );
  changeRef.current = change;

  return { values, busy, change };
}
