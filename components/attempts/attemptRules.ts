/**
 * What a failed money request says about the idempotency key it carried. Pure, shared by every flow that keeps its
 * unanswered requests on the phone.
 *
 * The server records at most one movement per customer and key, keeps the key as long as the row, and answers a repeat
 * as it answered the first. So a key may be dropped only when nothing exists, or can still appear, under it.
 */
import { requestOutcome } from '../ui/requestError';

/** One request that left this phone and has no clear answer yet. */
export interface OpenAttempt {
  key: string;
  /** When the last try without an answer was sent. */
  sentAt: number;
}

export type AttemptFailure =
  /** It may have gone through. */
  | { kind: 'unknown' }
  /**
   * `ended`: the server recorded this very movement, and it then failed.
   * `forget`: nothing exists or can still appear under this key, so the next movement gets a new one.
   */
  | { kind: 'refused'; message: string; ended: boolean; forget: boolean };

// The server's own texts. It names few refusals with a code (FINDINGS B240), so these are matched by their start.
/** This key's movement was recorded and then failed (`replaySale`, `withdrawalReplayFailed`, `withdrawalReplayGone`). */
const ENDED = /^(?:This (?:sale|withdrawal)|Your previous attempt with this request) did not go through/;

/**
 * Answers that say nothing about an earlier try: those given before the server looks the key up (session and PIN,
 * feature and device checks, the withdrawal slot), and a 503. Only a 503 marked NOTHING_DONE is read as a refusal, and
 * that mark speaks of its own request alone.
 */
const SILENT_STATUSES: ReadonlySet<number> = new Set([401, 403, 422, 429, 503]);

/** The 400s and 404s that also come before the lookup: the phone and PIN guards, the profile, the coin and its chain. */
const SILENT_TEXTS =
  /^Phone number verification|\btransaction PIN\b|^User (?:profile )?not found|^Unsupported chain|matches more than one network|is not available to sell/;

/** After this long an earlier request cannot still be running on the server. */
export const EARLIER_TRY_IS_OVER_MS = 5 * 60_000;

function statusOf(error: Error): number | null {
  return 'status' in error && typeof error.status === 'number' ? error.status : null;
}

/** `unansweredSince` is when an earlier try with this key got no answer; null when this was the first try. */
export function readAttemptFailure(error: unknown, unansweredSince: number | null, now: number): AttemptFailure {
  if (!(error instanceof Error) || requestOutcome(error) === 'unknown') return { kind: 'unknown' };
  const status = statusOf(error);
  const ended = ENDED.test(error.message);
  const spokeOfThisKey = status !== null && !SILENT_STATUSES.has(status) && !SILENT_TEXTS.test(error.message);
  return {
    kind: 'refused',
    message: error.message,
    ended,
    forget: unansweredSince === null || ended || (spokeOfThisKey && now - unansweredSince > EARLIER_TRY_IS_OVER_MS),
  };
}

/** An answer that does not say what happened. `requestOutcome` reads the name: unknown, never a refusal. */
export class UnansweredError extends Error {
  constructor() {
    super('No clear answer from the server');
    this.name = 'TimeoutError';
  }
}
