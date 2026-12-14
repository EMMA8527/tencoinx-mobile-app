/**
 * What a failed request tells the customer. Pure, shared by the sheets that send money actions.
 *
 * `rejected`: the server answered and refused (4xx). Its own words are shown and trying again is safe.
 * `unknown`: no answer arrived, or the server failed part-way (5xx). The action may have gone through, so it is never
 * shown as failed.
 */
export type RequestOutcome = 'rejected' | 'unknown';

function statusOf(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null || !('status' in error)) return undefined;
  return typeof error.status === 'number' ? error.status : undefined;
}

/** `services/api.ts` throws this text when an error reply has no message of its own (a gateway timeout, for one). */
const BARE_SERVER_ERROR = /^Request failed: 5\d\d$/;

export function requestOutcome(error: unknown): RequestOutcome {
  const status = statusOf(error);
  if (status !== undefined) return status >= 500 || status === 408 ? 'unknown' : 'rejected';
  // `fetch` rejects with a TypeError when no response arrived, and an AbortError on a timeout
  if (error instanceof TypeError) return 'unknown';
  if (!(error instanceof Error)) return 'unknown';
  if (error.name === 'AbortError' || error.name === 'TimeoutError') return 'unknown';
  return BARE_SERVER_ERROR.test(error.message) ? 'unknown' : 'rejected';
}

/** The server's own text for a refusal, `fallback` for everything else. */
export function requestErrorText(error: unknown, fallback: string): string {
  if (requestOutcome(error) === 'unknown' || !(error instanceof Error)) return fallback;
  const message = error.message.trim();
  return message.length > 0 ? message : fallback;
}
