import { useEffect, useState } from 'react';
import { STORAGE_KEYS } from '@/types/general';
import secureStorage from '@/utils/secureStorage';

/** The email that last logged in on this phone. */
export function readLastEmail(): Promise<string | null> {
  return secureStorage.getItem(STORAGE_KEYS.LAST_EMAIL);
}

/** Null until the phone's storage has been read. */
export function useLastEmail(): string | null {
  const [email, setEmail] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    readLastEmail()
      .catch(() => null)
      .then((found) => {
        if (active) setEmail(found);
      });
    return () => {
      active = false;
    };
  }, []);
  return email;
}
