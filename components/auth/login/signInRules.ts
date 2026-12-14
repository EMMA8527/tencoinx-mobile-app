/**
 * What a log-in request's answer leads to. Pure.
 * Run: node --experimental-strip-types --test components/auth/login/signInRules.test.ts
 */

/** Said only after the right password or the right code (D-039). The PIN never says it. */
export const ACCOUNT_RESTRICTED = 'ACCOUNT_RESTRICTED';
/** Support was asked for, and the account is open: it signs in as usual. */
export const ACCOUNT_OPEN = 'ACCOUNT_OPEN';

/** `support`: the support-only sign-in of a restricted customer. It is asked for in both steps. */
export type SignInFor = 'app' | 'support';

/** The step a refusal leads to, whichever step it was the answer to. Null: its words are shown where the customer is. */
export function nextAfterRefusal(wanted: SignInFor, code: string | undefined): 'restricted' | 'usual' | null {
  if (wanted === 'app' && code === ACCOUNT_RESTRICTED) return 'restricted';
  if (wanted === 'support' && code === ACCOUNT_OPEN) return 'usual';
  return null;
}

/** The password step answers with unchecked data; a reply without a user id cannot be continued. */
export function userIdOf(data: unknown): string | null {
  if (typeof data !== 'object' || data === null || !('userId' in data)) return null;
  return typeof data.userId === 'string' && data.userId !== '' ? data.userId : null;
}
