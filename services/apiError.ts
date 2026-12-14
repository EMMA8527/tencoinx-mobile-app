/** A reply that was not a success. `status` tells a refusal (4xx) from a server that failed part-way (5xx). */
export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/** What the server's session check answers (AuthGuard throws with no message, so Nest fills in this word). */
const SESSION_REFUSED = 'Unauthorized';

/**
 * True when a 401 means "this session is no longer valid": refresh it and send the request again.
 * A wrong PIN, password or code is also a 401, but carries its own message. Sending that again would count as a second
 * wrong attempt and lock the customer out early.
 */
export function isSessionRefusal(status: number, message: string | undefined): boolean {
  return status === 401 && (message === undefined || message === SESSION_REFUSED);
}

/**
 * The words to show for a refusal. A validation refusal sends a list that starts with a field name in lower case
 * ("city should not be empty"); the first entry is the one to fix first.
 */
export function refusalText(message: unknown): string | undefined {
  const isList = Array.isArray(message);
  const first: unknown = isList ? message[0] : message;
  if (typeof first !== 'string' || !first.trim()) return undefined;
  const text = first.trim();
  return isList ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

/** The 400 for an action that needs a verified identity ("Verify your identity before receiving crypto"). */
export function needsIdentity(error: unknown): boolean {
  return error instanceof ApiError && error.status === 400 && error.message.startsWith('Verify your identity');
}

/**
 * True when the server refused the session itself, so the customer has to log in again. No answer, a busy server or a
 * server error says nothing about the session, and must not log anyone out.
 */
export function endsSession(error: unknown): boolean {
  return error instanceof ApiError && [400, 401, 403].includes(error.status);
}
