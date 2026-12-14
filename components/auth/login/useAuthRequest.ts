import { useCallback, useEffect, useRef, useState } from 'react';
import { readAuthFailure, type AuthFailure } from './authText';

/** What the AuthContext calls answer. `data` is unchecked there, so it is unknown here. */
export interface AuthReply {
  success: boolean;
  message?: string;
  /** The server's own name for a refusal. */
  code?: string;
  data?: unknown;
}

/** After this long the screen says the answer is slow. */
const SLOW_MS = 8000;

/** Whole seconds until `timestamp`, read from the clock so it is right after the app was in the background. */
function useSecondsUntil(timestamp: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setNow(Date.now());
    if (timestamp <= Date.now()) return undefined;
    const timer = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= timestamp) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [timestamp]);
  return Math.max(0, Math.ceil((timestamp - now) / 1000));
}

export interface AuthRequest {
  busy: boolean;
  /** Running for longer than SLOW_MS. */
  slow: boolean;
  failure: AuthFailure | null;
  /** Seconds left of a "too many tries" wait; 0 when trying is allowed. */
  waitSeconds: number;
  /** Sends one request at a time: a second call while one runs, or during a wait, is ignored and resolves to null. */
  run: (call: () => Promise<AuthReply>) => Promise<AuthReply | null>;
  clearFailure: () => void;
}

export function useAuthRequest(): AuthRequest {
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState(false);
  const [failure, setFailure] = useState<AuthFailure | null>(null);
  const [waitUntil, setWaitUntil] = useState(0);
  // State lags a fast double tap by a render; the refs do not
  const running = useRef(false);
  const waitUntilRef = useRef(0);
  const waitSeconds = useSecondsUntil(waitUntil);

  const run = useCallback(async (call: () => Promise<AuthReply>): Promise<AuthReply | null> => {
    if (running.current || Date.now() < waitUntilRef.current) return null;
    running.current = true;
    setBusy(true);
    setFailure(null);
    const slowTimer = setTimeout(() => setSlow(true), SLOW_MS);
    let reply: AuthReply;
    try {
      reply = await call();
    } catch (error) {
      reply = { success: false, message: error instanceof Error ? error.message : undefined };
    } finally {
      clearTimeout(slowTimer);
      running.current = false;
      setSlow(false);
      setBusy(false);
    }
    if (!reply.success) {
      const next = readAuthFailure(reply.message);
      if (next.kind === 'limited') {
        waitUntilRef.current = Date.now() + next.waitSeconds * 1000;
        setWaitUntil(waitUntilRef.current);
      }
      setFailure(next);
    }
    return reply;
  }, []);

  const clearFailure = useCallback(() => setFailure(null), []);

  return { busy, slow, failure, waitSeconds, run, clearFailure };
}
