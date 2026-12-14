import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useRouter, useSegments } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { showToast } from '@/components/ui/Toast';
import { useAuth } from '@/contexts/AuthContext';
import { useIsLocked } from '@/hooks/useAppLock';
import { api } from '@/services/api';
import { isLocked } from '@/services/lockDevice';
import push from '@/services/push';
import { pushDevice } from '@/services/pushDevice';
import { STORAGE_KEYS } from '@/types/general';
import secureStorage from '@/utils/secureStorage';
import type { NotificationTarget } from './notificationModel';
import { foregroundText, pushTarget, staleQueries, supportOnlyTarget, type PushEvent } from './pushMessage';
import { takeMoneyMoved } from './pushMoment';
import { PushPromptSheet } from './PushPromptSheet';
import { askForPush } from './usePushPermission';

/** Lets the tab settle before the question covers it. */
const PROMPT_DELAY_MS = 1200;
/** Lets the screen's own requests go first. */
const RESUME_DELAY_MS = 3000;
/** A tap waits this long for the customer to log in or unlock. After that they are there for something else. */
const TAP_LIFETIME_MS = 10 * 60_000;

/**
 * Everything push does while the app runs: registers the phone, opens what was tapped, says what arrives while the app
 * is open, and asks for the permission once. Mounted once, beside the navigator. `ready`: the screen showing is the
 * right one for this customer (no launch or login redirect is pending).
 */
export function PushHost({ ready }: { ready: boolean }) {
  const { isAuthenticated, isLoading, session, sessionCount, userProfile, getToken, refreshUserProfile } = useAuth();
  const supportOnly = session.kind === 'support';
  const locked = useIsLocked();
  const queryClient = useQueryClient();
  const router = useRouter();
  const segments = useSegments();
  const root = segments[0];

  const pushEnabled = userProfile?.profile?.pushNotificationEnable;
  const latest = useRef({ isAuthenticated, supportOnly, pushEnabled, refreshUserProfile });
  latest.current = { isAuthenticated, supportOnly, pushEnabled, refreshUserProfile };

  const [tapped, setTapped] = useState<{ target: NotificationTarget; at: number } | null>(null);
  const [promptOpen, setPromptOpen] = useState(false);

  // Registration: at launch and with every new session (the server may have ended the token with the old one), on a new
  // token, and again on return after a failure. Nothing is sent while locked
  useEffect(() => {
    if (isLoading) return undefined;
    if (!isAuthenticated) void pushDevice.finishForgetting();
    else {
      pushDevice.signedIn(() => {
        // The first token a customer registers turns their push setting on at the server
        if (latest.current.pushEnabled === false) void latest.current.refreshUserProfile();
      });
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    const subscription = AppState.addEventListener('change', (state) => {
      clearTimeout(timer);
      if (state !== 'active') return;
      timer = setTimeout(() => {
        if (isLocked()) return;
        if (isAuthenticated) pushDevice.sync();
        else void pushDevice.finishForgetting();
      }, RESUME_DELAY_MS);
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
      if (isAuthenticated) pushDevice.signedOut();
    };
  }, [isAuthenticated, isLoading, sessionCount]);

  useEffect(() => pushDevice.watchToken(), []);

  const refresh = useCallback(
    (event: PushEvent | null) => {
      // Behind the lock nothing is asked of the server: the marked queries load when it opens
      const refetchType = isLocked() ? 'none' : 'active';
      for (const queryKey of staleQueries(event)) void queryClient.invalidateQueries({ queryKey, refetchType });
    },
    [queryClient],
  );

  useEffect(
    () =>
      push.onReceived((message) => {
        // Nothing about the account is said on the log-in screen or on the lock
        const { isAuthenticated: full, supportOnly: support } = latest.current;
        const target = support ? supportOnlyTarget(pushTarget(message)) : pushTarget(message);
        if (!full && !support) return;
        // Signed in to support only, nothing but an answer to a request is said
        if (support && target === null) return;
        refresh(message.event);
        if (isLocked()) return;
        const text = foregroundText(message);
        if (text) showToast(text, target ? { onPress: () => router.push(target) } : {});
      }),
    [refresh, router],
  );

  useEffect(
    () =>
      push.onTapped((message) => {
        refresh(message.event);
        const target = pushTarget(message);
        if (target) setTapped({ target, at: Date.now() });
      }),
    [refresh],
  );

  // A tap waits here through the launch screen, the log-in and the lock
  useEffect(() => {
    if (!tapped || !ready || !(isAuthenticated || supportOnly) || locked || root === 'auth') return;
    setTapped(null);
    const target = supportOnly ? supportOnlyTarget(tapped.target) : tapped.target;
    if (target && Date.now() - tapped.at < TAP_LIFETIME_MS) router.push(target);
  }, [tapped, ready, isAuthenticated, supportOnly, locked, root, router]);

  // The one time the app brings it up by itself: back on a tab after moving money
  useEffect(() => {
    if (!ready || !isAuthenticated || locked || root !== '(tabs)' || tapped) return undefined;
    let cancelled = false;
    const timer = setTimeout(() => {
      if (!takeMoneyMoved()) return;
      void (async () => {
        const [permission, seen] = await Promise.all([
          push.readPermission().catch(() => null),
          secureStorage.getItem(STORAGE_KEYS.PUSH_PROMPT_SEEN),
        ]);
        if (cancelled || permission !== 'askable' || seen !== null) return;
        await secureStorage.setItem(STORAGE_KEYS.PUSH_PROMPT_SEEN, '1');
        setPromptOpen(true);
      })();
    }, PROMPT_DELAY_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [ready, isAuthenticated, locked, root, tapped]);

  const turnOn = async () => {
    if ((await askForPush()) !== 'on' || latest.current.pushEnabled !== false) return;
    // Saying yes is a choice: the server's own switch follows it
    try {
      const token = await getToken();
      if (!token) return;
      await api.profile.updateNotification(token, { pushNotificationEnable: true });
      await refreshUserProfile();
    } catch {
      showToast("Notifications are allowed on this phone, but we couldn't turn them on for your account. Try in Settings.", { tone: 'error' });
    }
  };

  return <PushPromptSheet visible={promptOpen && isAuthenticated} onClose={() => setPromptOpen(false)} onAccepted={() => void turnOn()} />;
}
