import { useCallback, useEffect, useRef, useState } from 'react';
import * as Haptics from 'expo-haptics';
import type { PinStepBiometric } from '@/components/auth/login/PinStep';
import { useAuth } from '@/contexts/AuthContext';
import { useEnabledBiometric } from '@/hooks/useEnabledBiometric';
import { authenticateWithBiometrics } from '@/utils/biometric';

/**
 * Opening the lock with a fingerprint or face, for a customer who turned that on in Settings. Asked for by itself once
 * per lock, as soon as the app is on screen; after that there is the button. Null when it cannot open the app.
 * The phone's own passcode is not accepted: people share it, and the TENCOINX PIN is there for that.
 */
export function useLockBiometric({ sessionEnded, inFront }: { sessionEnded: boolean; inFront: boolean }): PinStepBiometric | null {
  const { unlock } = useAuth();
  const capability = useEnabledBiometric(!sessionEnded);
  const [busy, setBusy] = useState(false);
  const [missed, setMissed] = useState(false);
  const running = useRef(false);
  const offered = useRef(false);

  const run = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    setMissed(false);
    setBusy(true);
    try {
      if (await authenticateWithBiometrics('Unlock TENCOINX', { passcodeFallback: false })) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        await unlock();
      } else {
        setMissed(true);
      }
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, [unlock]);

  useEffect(() => {
    if (!capability || !inFront || offered.current) return;
    offered.current = true;
    void run();
  }, [capability, inFront, run]);

  if (!capability || sessionEnded) return null;
  return { capability, busy, missed, onPress: () => void run() };
}
