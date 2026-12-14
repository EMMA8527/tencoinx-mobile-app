import { useEffect, useState } from 'react';
import { getBiometricCapability, isBiometricEnabled, type BiometricCapability } from '@/utils/biometric';

/** The phone's biometrics when it has them, the person enrolled, and they turned them on in Settings. */
export function useEnabledBiometric(wanted: boolean): BiometricCapability | null {
  const [capability, setCapability] = useState<BiometricCapability | null>(null);
  useEffect(() => {
    if (!wanted) {
      setCapability(null);
      return undefined;
    }
    let active = true;
    // Neither helper rejects: both report "not available" on failure
    void Promise.all([getBiometricCapability(), isBiometricEnabled()]).then(([found, enabled]) => {
      if (active) setCapability(enabled && found.available && found.enrolled ? found : null);
    });
    return () => {
      active = false;
    };
  }, [wanted]);
  return capability;
}
