/**
 * What happens around one `POST /pay/withdraw`: which idempotency key it carries and what a
 * refusal means for it. Pure. The server answers a repeat with the same key with the first result and moves no
 * money again, so the key must survive every retry of the same withdrawal whose outcome is not known.
 * No imports, so `node --experimental-strip-types --test components/pay/withdraw/withdrawAttempt.test.ts` runs it as is.
 */

export interface WithdrawAttempt {
  key: string;
  amount: string;
  accountId: string;
  /** A request with this key got no clear answer, so the withdrawal may already exist. */
  unanswered: boolean;
}

/** The attempt to send: the previous one while it is for the same money to the same account, otherwise a new one. */
export function attemptFor(
  previous: WithdrawAttempt | null,
  amount: string,
  accountId: string,
  newKey: () => string,
): WithdrawAttempt {
  if (previous && previous.amount === amount && previous.accountId === accountId) return previous;
  return { key: newKey(), amount, accountId, unanswered: false };
}

/** The server's 409s for a key whose withdrawal was recorded and then failed, or was refused and released. */
const DID_NOT_GO_THROUGH = /did not go through/i;

/**
 * Whether a refusal settles the attempt. After an unanswered request it does only when the server says that withdrawal
 * did not go through: any other refusal (a limit, a lock) is about this try and says nothing about the first one.
 */
export function refusalSettles(attempt: WithdrawAttempt, message: string): boolean {
  return !attempt.unanswered || DID_NOT_GO_THROUGH.test(message);
}

/**
 * Refusals the customer fixes on the PIN pad itself: a wrong PIN, the lockout, a check still running. A 403 never is
 * one: it is a hold on the account, and the one after a PIN reset names the PIN too.
 */
export function isPinRefusal(message: string, status?: number): boolean {
  if (status === 403) return false;
  return /\bPIN\b/.test(message) || /previous request to finish/i.test(message);
}
