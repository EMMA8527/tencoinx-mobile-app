import { useCallback, useEffect, useRef, useState } from 'react';
import {
  authenticateWithBiometrics,
  getBiometricCapability,
  isBiometricEnabled,
  setBiometricEnabled,
  type BiometricCapability,
} from '@/utils/biometric';
import { useToast } from '@/hooks/useToast';

export interface BiometricLogin {
  /** The phone's own name for it: "Face ID". Null while checking, or when the phone has none. */
  label: string | null;
  on: boolean;
  /** Why it cannot be changed now. */
  blockedBy: string | null;
  toggle: (next: boolean) => void;
}

/** The "log in with Face ID" switch, kept on this phone. Turning it on asks for the face or finger first. */
export function useBiometricLogin(): BiometricLogin {
  const toast = useToast();
  const [capability, setCapability] = useState<BiometricCapability | null>(null);
  const [on, setOn] = useState(false);
  const asking = useRef(false);

  useEffect(() => {
    let active = true;
    // Neither helper rejects: both report "not available" on failure
    void Promise.all([getBiometricCapability(), isBiometricEnabled()]).then(([found, enabled]) => {
      if (!active) return;
      setCapability(found);
      setOn(enabled && found.available && found.enrolled);
    });
    return () => {
      active = false;
    };
  }, []);

  const toggle = useCallback(
    (next: boolean) => {
      if (asking.current || !capability) return;
      asking.current = true;
      const change = async () => {
        if (next && !(await authenticateWithBiometrics(`Turn on ${capability.label} for TENCOINX`))) {
          toast(`${capability.label} wasn't confirmed, so it stays off.`);
          return;
        }
        await setBiometricEnabled(next);
        // The helper hides a failed write, so read back what was really kept
        const kept = await isBiometricEnabled();
        setOn(kept);
        if (kept !== next) toast("This phone didn't save the change. Try again.", { tone: 'error' });
      };
      void change().finally(() => {
        asking.current = false;
      });
    },
    [capability, toast],
  );

  const blockedBy = !capability
    ? 'Checking this device'
    : !capability.available
      ? "This device doesn't support it."
      : !capability.enrolled
        ? `Set up ${capability.label} in your phone's settings first.`
        : null;

  return { label: capability?.available ? capability.label : null, on, blockedBy, toggle };
}
