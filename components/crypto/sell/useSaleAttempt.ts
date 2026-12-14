import { useCallback, useEffect, useState } from 'react';
import secureStorage from '@/utils/secureStorage';
import { parseAttempt, type SaleAttempt } from './saleAttempt';

const storageKey = (userId: string) => `tcx_sell_attempt_${userId}`;

export interface SaleAttemptStore {
  /** False until the phone's copy has been read: nothing may be sold before that. */
  loaded: boolean;
  attempt: SaleAttempt | null;
  /** Resolves once stored. Rejects when the phone could not store it: then the sale must not be sent. */
  save: (attempt: SaleAttempt) => Promise<void>;
  clear: () => void;
}

/** The last sale this customer sent from this phone, while its outcome is not known. In encrypted storage, without the PIN. */
export function useSaleAttempt(userId: string | null): SaleAttemptStore {
  const [state, setState] = useState<{ userId: string; attempt: SaleAttempt | null } | null>(null);

  useEffect(() => {
    if (userId === null) return undefined;
    let active = true;
    void secureStorage
      .getItem(storageKey(userId))
      .catch(() => null)
      .then((stored) => {
        if (active) setState({ userId, attempt: parseAttempt(stored) });
      });
    return () => {
      active = false;
    };
  }, [userId]);

  const save = useCallback(
    async (attempt: SaleAttempt) => {
      if (userId === null) throw new Error('Sign in again to continue.');
      await secureStorage.setItem(storageKey(userId), JSON.stringify(attempt));
      setState({ userId, attempt });
    },
    [userId],
  );

  const clear = useCallback(() => {
    if (userId === null) return;
    setState({ userId, attempt: null });
    void secureStorage.removeItem(storageKey(userId)).catch(() => undefined);
  }, [userId]);

  const own = state !== null && state.userId === userId ? state : null;
  return { loaded: own !== null, attempt: own?.attempt ?? null, save, clear };
}
