import { useCallback, useEffect, useState } from 'react';
import { isLocked } from '@/services/lockDevice';

const EVERY_MS = 5_000;
const GIVE_UP_MS = 2 * 60 * 1000;

/**
 * After the customer finishes the widget, the result reaches the server by webhook, a moment later. This asks the server
 * again every 5 seconds until `answer` (what the server says now) differs from what it said at the start, for 2 minutes
 * at most, so the screen says "waiting" and not "not verified". After that it shows the server's answer as it is.
 * It stops when the screen goes away, and skips its turns while the app is locked.
 */
export function useResultWatch(answer: string, refresh: () => Promise<unknown>) {
  const [watch, setWatch] = useState<{ since: number; answer: string } | null>(null);
  const start = useCallback(() => setWatch({ since: Date.now(), answer }), [answer]);
  const waiting = watch !== null && watch.answer === answer;

  useEffect(() => {
    if (watch === null) return undefined;
    if (!waiting) {
      // The answer arrived: a later change back (a corrected name clears a check) must not start the wait again
      setWatch(null);
      return undefined;
    }
    const timer = setInterval(() => {
      if (Date.now() - watch.since >= GIVE_UP_MS) setWatch(null);
      else if (!isLocked()) void refresh();
    }, EVERY_MS);
    return () => clearInterval(timer);
  }, [waiting, watch, refresh]);

  return { waiting, start };
}
