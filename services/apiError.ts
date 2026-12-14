/** A reply that was not a success. `status` tells a refusal (4xx) from a server that failed part-way (5xx). */
export class ApiError extends Error {
  readonly status: number;
  /** The server's own name for this refusal ("NOTHING_DONE"), when it sent one. */
  readonly code: string | undefined;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

/** The server refused the session itself, before it looked at the request. Only a new log-in helps. */
export class SessionEndedError extends ApiError {
  constructor() {
    super('Your session ended before this went through. Please try again.', 401);
    this.name = 'SessionEndedError';
  }
}

/** What the server's session check answers (AuthGuard throws with no message, so Nest fills in this word). */
const SESSION_REFUSED = 'Unauthorized';

/**
 * True when a 401 means "this session is no longer valid". A wrong PIN, password or code is also a 401, but carries its
 * own message and says nothing about the session.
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
