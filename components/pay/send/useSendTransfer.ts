import { useCallback, useRef, useState } from 'react';
import uuid from 'react-native-uuid';
import { UnansweredError } from '@/components/attempts/attemptRules';
import { createShelf, sendAttempt } from '@/components/attempts/attemptShelf';
import { useAttempts } from '@/components/attempts/useAttempts';
import { requestErrorText, requestOutcome } from '@/components/ui/requestError';
import { usePayApi } from '@/contexts/app/PayApiContext';
import secureStorage from '@/utils/secureStorage';
import { isSameTransfer, parseTransferAttempt, withTimeout, type SendAttempt, type SendDetails } from './sendAttempt';
import { parseSentTransfer, type SentTransfer } from './sendData';

/** The transfer is one database transaction on our own server; past this, the answer is not coming back to this call. */
const ANSWER_TIMEOUT_MS = 30_000;

const shelf = createShelf<SendAttempt>(secureStorage, parseTransferAttempt);

/** The customer's transfers without an answer, read from this phone. */
export function useOpenTransfers(userId: string | null) {
  const slot = userId === null ? null : `tcx_open_transfers_${userId}`;
  return { slot, attempts: useAttempts(shelf, slot) };
}

export type SendState =
  | { kind: 'idle' }
  /** No answer came: it may have gone through. Only the same key may be used again. */
  | { kind: 'checking'; attempt: SendAttempt }
  | { kind: 'sent'; details: SendDetails; transfer: SentTransfer; repeated: boolean }
  /** Refused after the wait for an answer had ended, so the PIN pad is no longer there to say it. */
  | { kind: 'refused'; details: SendDetails; message: string };

export interface SendTransfer {
  state: SendState;
  /** Sends it, or an open attempt again. Rejects with the server's refusal, or as unanswered after moving to `checking`. */
  submit: (details: SendDetails | SendAttempt, pin: string) => Promise<void>;
  /** Shows an open transfer as still being checked. */
  check: (attempt: SendAttempt) => void;
  /** Back to a fresh transfer. One without an answer stays on the phone, with its key. */
  reset: () => void;
}

export function useSendTransfer(slot: string, unanswered: SendAttempt | null): SendTransfer {
  const { paySend, payBalanceRefetch } = usePayApi();
  const [state, setState] = useState<SendState>(unanswered ? { kind: 'checking', attempt: unanswered } : { kind: 'idle' });
  /** Raised on leaving a transfer: a late answer to it must not take over the screen. */
  const run = useRef(0);

  const submit = useCallback(
    async (details: SendDetails | SendAttempt, pin: string): Promise<void> => {
      const thisRun = run.current;
      let stoppedWaiting = false;
      const fresh: SendAttempt = 'key' in details ? details : { ...details, key: String(uuid.v4()), sentAt: 0 };
      let sending = fresh;

      const request = sendAttempt({
        shelf,
        slot,
        noun: 'transfer',
        fresh,
        same: isSameTransfer,
        repeatOf: 'key' in details ? details.key : undefined,
        now: Date.now,
        send: async (attempt) => {
          sending = attempt;
          const { key: idempotencyKey, receiverId, amount, note } = attempt;
          const body: unknown = await paySend({ receiverId, amount, note: note === '' ? undefined : note, pin, idempotencyKey });
          const transfer = parseSentTransfer(body);
          if (!transfer) throw new UnansweredError();
          return transfer;
        },
      }).then((result) => {
        // Runs whenever the answer arrives, also after the wait below has given up
        const current = thisRun === run.current;
        switch (result.kind) {
          case 'accepted':
            if (current) setState({ kind: 'sent', details: fresh, transfer: result.answer, repeated: result.repeated });
            return;
          case 'unknown':
            throw new UnansweredError();
          case 'refused':
            if (current && stoppedWaiting && result.settled) {
              const message = requestErrorText(result.error, "It didn't go through. No money was sent.");
              setState({ kind: 'refused', details: fresh, message });
            }
            throw result.error;
        }
      });

      try {
        await withTimeout(request, ANSWER_TIMEOUT_MS);
      } catch (error) {
        if (requestOutcome(error) === 'unknown') {
          stoppedWaiting = true;
          if (thisRun === run.current) setState({ kind: 'checking', attempt: sending });
          // The balance tells the person whether it left; a failed refresh keeps the cached one
          void payBalanceRefetch();
        }
        throw error;
      }
    },
    [slot, paySend, payBalanceRefetch],
  );

  const check = useCallback((attempt: SendAttempt) => {
    run.current += 1;
    setState({ kind: 'checking', attempt });
  }, []);
  const reset = useCallback(() => {
    run.current += 1;
    setState({ kind: 'idle' });
  }, []);

  return { state, submit, check, reset };
}
