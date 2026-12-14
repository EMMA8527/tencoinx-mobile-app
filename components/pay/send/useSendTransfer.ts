import { useCallback, useEffect, useRef, useState } from 'react';
import uuid from 'react-native-uuid';
import { usePayApi } from '@/contexts/app/PayApiContext';
import { requestErrorText, requestOutcome } from '@/components/ui/requestError';
import secureStorage from '@/utils/secureStorage';
import { attemptFor, readStoredAttempt, SendUnansweredError, withTimeout, type SendAttempt, type SendDetails } from './sendAttempt';
import { parseSentTransfer, type SentTransfer } from './sendData';

/** The transfer is one database transaction on our own server; past this, the answer is not coming back to this call. */
const ANSWER_TIMEOUT_MS = 30_000;

/**
 * The transfer with no answer yet. Written before the request leaves and removed once the outcome is known, so closing
 * the app in between cannot lose the key and turn a retry into a second payment. Never holds the PIN.
 */
const STORED_ATTEMPT_KEY = 'tcx_unresolved_send';

async function storeAttempt(attempt: SendAttempt): Promise<void> {
  try {
    await secureStorage.setItem(STORED_ATTEMPT_KEY, JSON.stringify(attempt));
  } catch {
    // The key still lives in memory for as long as this screen does
  }
}

/** Only this attempt: a late answer must not remove the record of a newer one. */
async function forgetAttempt(attempt: SendAttempt): Promise<void> {
  try {
    const stored = readStoredAttempt(await secureStorage.getItem(STORED_ATTEMPT_KEY), attempt.userId);
    if (stored?.idempotencyKey === attempt.idempotencyKey) await secureStorage.removeItem(STORED_ATTEMPT_KEY);
  } catch {
    // Left behind, it only asks the person to check a transfer that the same key cannot pay again
  }
}

export type SendState =
  | { kind: 'restoring' }
  | { kind: 'idle' }
  /** No answer came: it may have gone through. Only the same key may be used again. */
  | { kind: 'checking'; attempt: SendAttempt }
  | { kind: 'sent'; attempt: SendAttempt; transfer: SentTransfer }
  /** The refusal arrived after we had stopped waiting for it. */
  | { kind: 'refused'; attempt: SendAttempt; message: string };

export interface SendTransfer {
  state: SendState;
  /** Fixes what is about to be sent, and its key. Returns the attempt to show and submit. */
  prepare: (details: Omit<SendDetails, 'userId'>) => SendAttempt;
  /** Sends it. Rejects with the server's refusal, or with an unknown outcome after moving to `checking`. */
  submit: (attempt: SendAttempt, pin: string) => Promise<void>;
  /** Back to a fresh transfer with a fresh key. */
  reset: () => void;
}

export function useSendTransfer(userId: string): SendTransfer {
  const { paySend, payBalanceRefetch } = usePayApi();
  const [state, setState] = useState<SendState>({ kind: 'restoring' });
  const prepared = useRef<SendAttempt | null>(null);
  /** An earlier try at this attempt has no known outcome, so a later refusal says nothing about it. */
  const unresolved = useRef(false);
  const latestTry = useRef(0);
  /** Raised by `reset`: a late answer to the transfer left behind must not take over the new one. */
  const run = useRef(0);

  useEffect(() => {
    let active = true;
    const restore = async () => {
      const stored = await secureStorage.getItem(STORED_ATTEMPT_KEY).catch(() => null);
      if (!active) return;
      const attempt = readStoredAttempt(stored, userId);
      prepared.current = attempt;
      unresolved.current = attempt !== null;
      setState(attempt ? { kind: 'checking', attempt } : { kind: 'idle' });
    };
    void restore();
    return () => {
      active = false;
    };
  }, [userId]);

  const prepare = useCallback(
    (details: Omit<SendDetails, 'userId'>): SendAttempt => {
      const attempt = attemptFor(prepared.current, { ...details, userId }, () => String(uuid.v4()));
      prepared.current = attempt;
      return attempt;
    },
    [userId],
  );

  const submit = useCallback(
    async (attempt: SendAttempt, pin: string): Promise<void> => {
      const thisRun = run.current;
      const thisTry = (latestTry.current += 1);
      const firstTry = !unresolved.current;
      let stoppedWaiting = false;

      const send = async (): Promise<SentTransfer> => {
        await storeAttempt(attempt);
        const payload = {
          receiverId: attempt.receiverId,
          amount: attempt.amount,
          note: attempt.note === '' ? undefined : attempt.note,
          pin,
          idempotencyKey: attempt.idempotencyKey,
        };
        const body: unknown = await paySend(payload);
        const transfer = parseSentTransfer(body);
        if (!transfer) throw new SendUnansweredError();
        return transfer;
      };

      // Runs whenever the answer arrives, also after the wait below has given up, and after the screen has closed
      const request = send().then(
        async (transfer) => {
          await forgetAttempt(attempt);
          if (thisRun !== run.current) return;
          unresolved.current = false;
          prepared.current = null;
          setState({ kind: 'sent', attempt, transfer });
        },
        async (error: unknown) => {
          if (requestOutcome(error) === 'rejected' && firstTry && thisRun === run.current && thisTry === latestTry.current) {
            unresolved.current = false;
            await forgetAttempt(attempt);
            if (stoppedWaiting) {
              setState({ kind: 'refused', attempt, message: requestErrorText(error, "It didn't go through. No money was sent.") });
            }
          }
          throw error;
        },
      );

      try {
        await withTimeout(request, ANSWER_TIMEOUT_MS);
      } catch (error) {
        if (requestOutcome(error) === 'unknown') {
          stoppedWaiting = true;
          unresolved.current = true;
          setState({ kind: 'checking', attempt });
          // The balance tells the person whether it left; a failed refresh keeps the cached one
          void payBalanceRefetch();
        }
        throw error;
      }
    },
    [paySend, payBalanceRefetch],
  );

  const reset = useCallback(() => {
    if (prepared.current) void forgetAttempt(prepared.current);
    prepared.current = null;
    unresolved.current = false;
    run.current += 1;
    setState({ kind: 'idle' });
  }, []);

  return { state, prepare, submit, reset };
}
