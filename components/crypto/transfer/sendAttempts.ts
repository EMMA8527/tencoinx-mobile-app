/**
 * Idempotency keys for crypto sends. Pure, no imports, so
 * `node --experimental-strip-types --test components/crypto/transfer/sendAttempts.test.ts` runs it as is.
 *
 * The server records one withdrawal per key and answers a repeat as it answered the first. So one send (same coin,
 * network, address and amount) keeps one key for every try, and the key is dropped only once that send is settled.
 * A key is kept after a refusal too: a wrong PIN on a retry says nothing about a first try whose answer was lost.
 */

export interface SendDetails {
  token: string;
  chain: string;
  address: string;
  amount: string;
}

export interface SendAttempts {
  /** The key for this send: the one already used for the same details, or a new one. */
  keyFor: (details: SendDetails) => string;
  /** The send is settled (accepted, or recorded as failed): the next one with the same details is a new send. */
  settle: (details: SendDetails) => void;
}

const idOf = ({ token, chain, address, amount }: SendDetails): string => JSON.stringify([token, chain, address, amount]);

export function createSendAttempts(newKey: () => string): SendAttempts {
  const open = new Map<string, string>();
  return {
    keyFor: (details) => {
      const id = idOf(details);
      const key = open.get(id) ?? newKey();
      open.set(id, key);
      return key;
    },
    settle: (details) => {
      open.delete(idOf(details));
    },
  };
}

/** The server's 409 for a key whose withdrawal was recorded and then failed (`withdrawalReplayFailed`). It needs a new key. */
const RECORDED_AS_FAILED = 'This withdrawal did not go through. Please start a new withdrawal.';

export function isRecordedAsFailed(error: unknown): boolean {
  return error instanceof Error && error.message === RECORDED_AS_FAILED;
}

/**
 * Says what the customer cannot see in the balance refusal: the balance shown does not leave out sends still being
 * confirmed. Everything else goes through untouched, so `PinSheet` can tell a refusal from a lost answer.
 */
export function describeSendError(error: unknown): unknown {
  return error instanceof Error && error.message === 'Insufficient balance'
    ? new Error('Insufficient balance. Part of it may be held by a send that is still being confirmed.')
    : error;
}
