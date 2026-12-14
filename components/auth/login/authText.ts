/** Pure text and validation rules for the log-in and password-reset screens. No I/O, nothing secret is kept. */

/**
 * Why a request did not succeed.
 * `refused`: the server answered; its own words are shown.
 * `limited`: too many tries (429); its words, and `waitSeconds` before the next try.
 * `pinLocked`: PIN log-in is off until a password log-in.
 * `unknown`: no usable answer arrived, so the request may or may not have gone through.
 */
export type AuthFailure =
  | { kind: 'refused' | 'pinLocked' | 'unknown'; message: string }
  | { kind: 'limited'; message: string; waitSeconds: number };

/** The app's pause when the server says "wait a moment" without saying how long. */
const DEFAULT_WAIT_SECONDS = 60;

const OFFLINE_MESSAGE = "We can't reach TENCOINX. Check your connection and try again.";
const NO_ANSWER_MESSAGE = "TENCOINX isn't answering right now. Try again in a moment.";

/** What `fetch` says on iOS, Android, Chrome, Firefox and Safari when no response arrived. */
const NO_CONNECTION = /network request failed|failed to fetch|networkerror|load failed|timed? ?out|aborted|appears to be offline|connection was lost/i;
/** `services/api.ts` without a server message, the server's generic 500, and the context's own "missing token data". */
const NO_ANSWER = /^Request failed: 5\d\d$|^Something went wrong\. Please try again\.$|missing token data/i;
const LIMITED = /^too many\b/i;
const PIN_LOCKED = /^PIN sign-in is locked/i;
const STATED_WAIT = /try again in (\d+) (second|minute|hour)/i;
const UNIT_SECONDS: Record<string, number> = { second: 1, minute: 60, hour: 3600 };

/**
 * AuthContext reports a failure as text only (no HTTP status), so the kind is read from the words the server and
 * `fetch` use. Anything unrecognised is the server's own text and is shown as it is.
 */
export function readAuthFailure(message: string | undefined): AuthFailure {
  const text = message?.trim() ?? '';
  if (NO_CONNECTION.test(text)) return { kind: 'unknown', message: OFFLINE_MESSAGE };
  if (text === '' || NO_ANSWER.test(text)) return { kind: 'unknown', message: NO_ANSWER_MESSAGE };
  if (PIN_LOCKED.test(text)) return { kind: 'pinLocked', message: text };
  if (LIMITED.test(text)) return { kind: 'limited', message: text, waitSeconds: statedWaitSeconds(text) };
  return { kind: 'refused', message: text };
}

function statedWaitSeconds(text: string): number {
  const match = STATED_WAIT.exec(text);
  if (!match) return DEFAULT_WAIT_SECONDS;
  return Number(match[1]) * (UNIT_SECONDS[match[2].toLowerCase()] ?? 1);
}

/** 75 is "1:15". */
export function formatWait(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** The form the server stores and compares. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function emailProblem(email: string): string | undefined {
  const value = email.trim();
  if (value === '') return 'Enter your email address.';
  return EMAIL.test(value) ? undefined : 'Enter a full email address, like emma@example.com.';
}

/** "emma@example.com" is "e•••@example.com". The dots are always three, so the length is not given away. */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf('@');
  if (at < 1) return '•••';
  return `${email[0]}•••${email.slice(at)}`;
}

export const SWITCH_ACCOUNT_TITLE = 'Use another account?';

export function switchAccountBody(account: string): string {
  return `This phone will forget ${account} and its app settings. The account itself stays as it is: log in with its email and password at any time.`;
}

export const PASSWORD_RULE = '8 or more characters, with a letter and a number.';
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 72;

/** The server's rule (ResetPasswordDto): 8 to 72 characters with a letter and a digit. */
export function newPasswordProblem(password: string): string | undefined {
  if (password === '') return 'Enter a new password.';
  if (password.length < PASSWORD_MIN) return 'Too short. Use 8 or more characters.';
  if (password.length > PASSWORD_MAX) return 'Too long. Use 72 characters or fewer.';
  if (!/[A-Za-z]/.test(password)) return 'Add at least one letter.';
  if (!/\d/.test(password)) return 'Add at least one number.';
  return undefined;
}

export function confirmPasswordProblem(password: string, confirmation: string): string | undefined {
  if (confirmation === '') return 'Type the new password again.';
  return confirmation === password ? undefined : "Passwords don't match. Type the same password again.";
}
