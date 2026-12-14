import { useCallback, useEffect, useState } from 'react';
import {
  authenticateWithBiometrics,
  getBiometricCapability,
  isBiometricEnabled,
  setBiometricEnabled,
  type BiometricCapability,
} from '@/utils/biometric';
import { showToast } from '@/components/ui/Toast';

export type BiometricAvailability =
  /** Still asking the phone. */
  | { state: 'checking' }
  /** No sensor, or this is the web build. */
  | { state: 'unsupported' }
  /** The phone has a sensor but nothing is set up on it. */
  | { state: 'notEnrolled'; label: string }
  | { state: 'ready'; label: string };

export interface BiometricSetting {
  availability: BiometricAvailability;
  /** Only ever true on a phone that can use it, so the switch never claims more than the phone allows. */
  enabled: boolean;
  /** The phone is confirming the person, or the change is being stored. */
  busy: boolean;
  change: (next: boolean) => Promise<void>;
}

function availabilityOf(capability: BiometricCapability): BiometricAvailability {
  if (!capability.available) return { state: 'unsupported' };
  if (!capability.enrolled) return { state: 'notEnrolled', label: capability.label };
  return { state: 'ready', label: capability.label };
}

/**
 * Biometric sign-in, the same flag the sign-in screen and the PIN sheet read (utils/biometric.ts). Turning it on needs
 * the phone to confirm the person first, so a borrowed, unlocked phone cannot switch it on.
 */
export function useBiometricSetting(): BiometricSetting {
  const [availability, setAvailability] = useState<BiometricAvailability>({ state: 'checking' });
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    void Promise.all([getBiometricCapability(), isBiometricEnabled()]).then(([capability, stored]) => {
      if (!active) return;
      setAvailability(availabilityOf(capability));
      setEnabled(stored && capability.available && capability.enrolled);
    });
    return () => {
      active = false;
    };
  }, []);

  const change = useCallback(
    async (next: boolean) => {
      if (busy || availability.state !== 'ready') return;
      setBusy(true);
      try {
        if (next) {
          const confirmed = await authenticateWithBiometrics(`Turn on ${availability.label} for TENCOINX`);
          if (!confirmed) {
            showToast(`${availability.label} sign-in stays off. We couldn't confirm it was you.`, { tone: 'error' });
            return;
          }
        }
        await setBiometricEnabled(next);
        setEnabled(next);
      } catch {
        showToast("That didn't save. Try again.", { tone: 'error' });
      } finally {
        setBusy(false);
      }
    },
    [availability, busy],
  );

  return { availability, enabled, busy, change };
}
