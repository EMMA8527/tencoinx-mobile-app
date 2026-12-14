import { useCallback, useEffect, useRef, useState } from 'react';
import secureStorage from '@/utils/secureStorage';
import { EMPTY_MEMORY, parseMemory, type BuyMemory } from './order';

const storageKey = (userId: string) => `tcx_buy_orders_${userId}`;

/**
 * What this phone remembers about the customer's buys, in encrypted storage. It opens the latest order's payment details
 * at once when the customer comes back from their bank app, and follows up a request that got no answer.
 * Null until it has been read. No PIN is ever stored.
 */
export function useBuyMemory(userId: string | null) {
  const [memory, setMemory] = useState<BuyMemory | null>(null);
  const current = useRef<BuyMemory>(EMPTY_MEMORY);
  const writes = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    setMemory(null);
    current.current = EMPTY_MEMORY;
    if (userId === null) return undefined;
    let active = true;
    void secureStorage
      .getItem(storageKey(userId))
      .catch(() => null)
      .then((stored) => {
        if (!active) return;
        current.current = parseMemory(stored, Date.now());
        setMemory(current.current);
      });
    return () => {
      active = false;
    };
  }, [userId]);

  /** Applies a change and resolves once it is stored. Writes keep their order. A failed write leaves the screen working. */
  const update = useCallback(
    (change: (memory: BuyMemory) => BuyMemory): Promise<void> => {
      if (userId === null) return Promise.resolve();
      const next = change(current.current);
      current.current = next;
      setMemory(next);
      const empty = next.orders.length === 0 && next.attempt === null;
      writes.current = writes.current
        .then(() =>
          empty
            ? secureStorage.removeItem(storageKey(userId))
            : secureStorage.setItem(storageKey(userId), JSON.stringify(next)),
        )
        .catch(() => undefined);
      return writes.current;
    },
    [userId],
  );

  return { memory, update };
}
