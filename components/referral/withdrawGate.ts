/**
 * Whether Withdraw can be used right now, and when it cannot, the one plain sentence that says why. The button is
 * never just dimmed: the sentence sits under it at full strength and a press on it repeats it. The reasons the server
 * gives (below the minimum, not verified, nothing available, a limit, a withdrawal already pending) arrive as its own
 * message and are shown as sent. No imports, so `node --test components/referral/withdrawGate.test.ts` runs it as is.
 */

export type WithdrawGate =
  /** The balance is on its way: the button shows its spinner and waits. */
  | { readonly kind: 'loading' }
  | { readonly kind: 'open' }
  | { readonly kind: 'blocked'; readonly message: string; readonly verifyIdentity: boolean };

export type GateAvailability =
  | { readonly allowed: true }
  | { readonly allowed: false; readonly reason: 'not_verified' | 'below_minimum' | 'nothing_available' | 'other'; readonly message: string };

export interface GateInput {
  /** The device has no connection (money actions are disabled with that reason). */
  readonly offline: boolean;
  /** The summary has never loaded. */
  readonly summaryPending: boolean;
  /** What the server last said, if it has said anything. */
  readonly availability: GateAvailability | null;
}

export const OFFLINE_REASON = "You're offline.";
export const UNKNOWN_BALANCE_REASON = "We couldn't load your balance.";

export function withdrawGate({ offline, summaryPending, availability }: GateInput): WithdrawGate {
  if (offline) return { kind: 'blocked', message: OFFLINE_REASON, verifyIdentity: false };
  if (availability === null) {
    return summaryPending ? { kind: 'loading' } : { kind: 'blocked', message: UNKNOWN_BALANCE_REASON, verifyIdentity: false };
  }
  if (availability.allowed) return { kind: 'open' };
  return { kind: 'blocked', message: availability.message, verifyIdentity: availability.reason === 'not_verified' };
}
