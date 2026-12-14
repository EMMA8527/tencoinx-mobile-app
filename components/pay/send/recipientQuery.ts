/**
 * Reads what the person typed into the one "Who are you sending to?" field and says which lookup it is. Pure, linear in
 * the length of the text. The rules follow the backend (FindRecipientDto, USERNAME_PATTERN, parsePhone): a lookup only
 * runs once the text could match somebody, because the server allows 30 lookups in 15 minutes.
 */
export type SearchBy = 'username' | 'email' | 'phone' | 'uid';

export interface RecipientLookup {
  searchBy: SearchBy;
  query: string;
}

export type ParsedQuery =
  | { kind: 'empty' }
  /** Could still become a lookup; `hint` says what is missing, when that is worth saying. */
  | { kind: 'incomplete'; hint?: string }
  | { kind: 'ready'; lookup: RecipientLookup };

const USERNAME_CHARS = /^[a-z0-9_]+$/;
const USERNAME_MIN = 3;
const USERNAME_MAX = 20;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UID_START = /^tcx-/i;
const UID = /^tcx-[a-z0-9-]{4,}$/i;
/** Digits with the marks people put between them, and an optional leading plus. */
const PHONE_CHARS = /^\+?[\d\s().-]+$/;
const PHONE_MIN_DIGITS = 10;
const PHONE_MAX_DIGITS = 15;

/**
 * `dialCode` is the sender's own country code ("+234"), used for a number typed the local way ("0803 123 4567"). The
 * trunk 0 stays in the query: the server drops it where that country has one.
 */
export function parseRecipientQuery(text: string, dialCode: string | null): ParsedQuery {
  const typed = text.trim();
  if (typed === '' || typed === '@') return { kind: 'empty' };

  if (typed.startsWith('@')) return parseUsername(typed.slice(1));
  if (UID_START.test(typed)) {
    return UID.test(typed) ? { kind: 'ready', lookup: { searchBy: 'uid', query: typed.toUpperCase() } } : { kind: 'incomplete' };
  }
  if (typed.includes('@')) {
    return EMAIL.test(typed) ? { kind: 'ready', lookup: { searchBy: 'email', query: typed.toLowerCase() } } : { kind: 'incomplete' };
  }
  if (PHONE_CHARS.test(typed)) return parsePhone(typed, dialCode);
  return parseUsername(typed);
}

function parseUsername(raw: string): ParsedQuery {
  const username = raw.trim().toLowerCase();
  if (!USERNAME_CHARS.test(username)) {
    return { kind: 'incomplete', hint: 'Usernames have only letters, numbers and underscores.' };
  }
  if (username.length < USERNAME_MIN) return { kind: 'incomplete' };
  if (username.length > USERNAME_MAX) return { kind: 'incomplete', hint: `Usernames have at most ${USERNAME_MAX} characters.` };
  return { kind: 'ready', lookup: { searchBy: 'username', query: username } };
}

function parsePhone(typed: string, dialCode: string | null): ParsedQuery {
  let digits = typed.replace(/\D/g, '');
  if (!typed.startsWith('+')) {
    if (digits.startsWith('00')) digits = digits.slice(2);
    else if (digits.startsWith('0')) {
      const code = (dialCode ?? '').replace(/\D/g, '');
      if (code === '') return { kind: 'incomplete', hint: 'Start the number with its country code, like +234.' };
      digits = code + digits;
    }
  }
  if (digits.length < PHONE_MIN_DIGITS) return { kind: 'incomplete' };
  if (digits.length > PHONE_MAX_DIGITS) return { kind: 'incomplete', hint: 'That phone number is too long.' };
  return { kind: 'ready', lookup: { searchBy: 'phone', query: `+${digits}` } };
}

/** One lookup's identity: answers are kept under it, and an answer to an older one is dropped. */
export function lookupKey({ searchBy, query }: RecipientLookup): string {
  return `${searchBy}:${query}`;
}

export interface OwnIdentity {
  username?: string | null;
  email?: string | null;
  /** Stored by the server as digits, without the plus. */
  phone?: string | null;
  uid?: string | null;
}

/** The server answers "Recipient not found" for the sender's own details; this lets the screen say why. */
export function isOwnLookup({ searchBy, query }: RecipientLookup, own: OwnIdentity): boolean {
  if (searchBy === 'phone') {
    const mine = (own.phone ?? '').replace(/\D/g, '');
    return mine !== '' && query.slice(1) === mine;
  }
  const mine = (own[searchBy] ?? '').trim().toLowerCase();
  return mine !== '' && query.toLowerCase() === mine;
}
