import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import push, { type PushPermission } from '@/services/push';
import { isLocked } from '@/services/lockDevice';
import { pushDevice } from '@/services/pushDevice';

/**
 * Shows the phone's own question, then registers the phone. Never rejects: a phone that could not be asked reads as it
 * was.
 */
export async function askForPush(): Promise<PushPermission> {
  const answer = await push.askPermission().catch(() => push.readPermission()).catch((): PushPermission => 'askable');
  if (answer === 'on') pushDevice.sync();
  return answer;
}

/** What the phone allows, read again on every visit and on the way back from its settings. Null until first read. */
export function usePushPermission(): { permission: PushPermission | null; ask: () => Promise<PushPermission> } {
  const [permission, setPermission] = useState<PushPermission | null>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const read = useCallback(async () => {
    const current = await push.readPermission().catch(() => null);
    if (!mounted.current || current === null) return;
    setPermission(current);
    if (current === 'on') pushDevice.sync();
  }, []);

  useFocusEffect(
    useCallback(() => {
      void read();
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active' && !isLocked()) void read();
      });
      return () => subscription.remove();
    }, [read]),
  );

  const ask = useCallback(async () => {
    const answer = await askForPush();
    if (mounted.current) setPermission(answer);
    return answer;
  }, []);

  return { permission, ask };
}
