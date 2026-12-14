import { useCallback, useEffect, useState } from 'react';
import type { OpenAttempt } from './attemptRules';
import type { AttemptShelf } from './attemptShelf';

export interface Attempts<T extends OpenAttempt> {
  /** `loading` and `unreadable`: an earlier request may still be open, so nothing new may be sent. */
  status: 'loading' | 'unreadable' | 'ready';
  /** Oldest first. */
  open: readonly T[];
  /** Reads the phone again. */
  retry: () => void;
}

/** The customer's requests without an answer, as this phone has them. `slot` is null while nobody is signed in. */
export function useAttempts<T extends OpenAttempt>(shelf: AttemptShelf<T>, slot: string | null): Attempts<T> {
  /** `open` is null when the phone could not read its record. */
  const [state, setState] = useState<{ slot: string; open: readonly T[] | null } | null>(null);
  const [reads, setReads] = useState(0);

  useEffect(() => {
    if (slot === null) return undefined;
    let active = true;
    const stop = shelf.listen(slot, (open) => setState({ slot, open }));
    // A change that changes nothing: it waits for writes under way, and tells every listener what is stored
    shelf
      .change(slot, (open) => open)
      .catch(() => {
        if (active) setState({ slot, open: null });
      });
    return () => {
      active = false;
      stop();
    };
  }, [shelf, slot, reads]);

  const retry = useCallback(() => {
    setState(null);
    setReads((count) => count + 1);
  }, []);

  const own = state !== null && state.slot === slot ? state : null;
  const status = own === null ? 'loading' : own.open === null ? 'unreadable' : 'ready';
  return { status, open: own?.open ?? [], retry };
}
