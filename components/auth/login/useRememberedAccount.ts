import { useEffect, useState } from 'react';
import { STORAGE_KEYS } from '@/types/general';
import { getBiometricCapability, isBiometricEnabled, type BiometricCapability } from '@/utils/biometric';
import secureStorage from '@/utils/secureStorage';

export interface RememberedAccount {
  /** The email that last logged in on this phone. */
  email: string | null;
  /**
   * Set only when biometrics can finish a log-in: switched on in Settings, enrolled on the phone, and a saved session
   * to unlock (AuthContext.loginWithBiometric reopens that session; it cannot start a new one).
   */
  biometric: BiometricCapability | null;
}

export function readLastEmail(): Promise<string | null> {
  return secureStorage.getItem(STORAGE_KEYS.LAST_EMAIL);
}

async function readAccount(): Promise<RememberedAccount> {
  const [email, token, user, enabled, capability] = await Promise.all([
    readLastEmail(),
    secureStorage.getItem(STORAGE_KEYS.TOKEN),
    secureStorage.getItem(STORAGE_KEYS.USER),
    isBiometricEnabled(),
    getBiometricCapability(),
  ]);
  const usable = enabled && capability.available && capability.enrolled && Boolean(token && user);
  return { email, biometric: usable ? capability : null };
}

/** Null until the phone's storage has been read. */
export function useRememberedAccount(): RememberedAccount | null {
  const [account, setAccount] = useState<RememberedAccount | null>(null);
  useEffect(() => {
    let active = true;
    readAccount()
      .catch(() => ({ email: null, biometric: null }))
      .then((found) => {
        if (active) setAccount(found);
      });
    return () => {
      active = false;
    };
  }, []);
  return account;
}
