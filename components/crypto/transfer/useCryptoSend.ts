import { useCallback } from 'react';
import uuid from 'react-native-uuid';
import { createShelf, sendAttempt, type AttemptResult } from '@/components/attempts/attemptShelf';
import { useAttempts } from '@/components/attempts/useAttempts';
import { useAuth } from '@/contexts/AuthContext';
import { useCryptoApi } from '@/contexts/app/CryptoApiContext';
import secureStorage from '@/utils/secureStorage';
import { isSameSend, parseSendAttempt, type SendAttempt, type SendDetails } from './sendAttempts';

const shelf = createShelf<SendAttempt>(secureStorage, parseSendAttempt);

export interface ApprovedSend extends SendDetails {
  networkName: string;
}

/** The customer's sends without an answer, and the one way to send. `repeat` sends an open one again. */
export function useCryptoSend() {
  const { user, userProfile } = useAuth();
  const userId = user?.id ?? userProfile?.id ?? null;
  const slot = userId === null ? null : `tcx_open_sends_${userId}`;
  const attempts = useAttempts(shelf, slot);
  const { withdrawCrypto } = useCryptoApi();

  const send = useCallback(
    async (approved: ApprovedSend, pin: string, repeat?: SendAttempt): Promise<AttemptResult<SendAttempt, unknown>> => {
      if (slot === null) throw new Error('Sign in again to continue.');
      const { token, chain, address, amount, networkName } = approved;
      return sendAttempt<SendAttempt, unknown>({
        shelf,
        slot,
        noun: 'send',
        fresh: repeat ?? { token, chain, address, amount, networkName, key: String(uuid.v4()), sentAt: 0 },
        same: isSameSend,
        repeatOf: repeat?.key,
        now: Date.now,
        // From the attempt, never from the form: the server refuses a key whose details changed
        send: (attempt) =>
          withdrawCrypto({
            idempotencyKey: attempt.key,
            token: attempt.token,
            chain: attempt.chain,
            address: attempt.address,
            amount: attempt.amount,
            pin,
          }),
      });
    },
    [slot, withdrawCrypto],
  );

  return { attempts, send };
}
