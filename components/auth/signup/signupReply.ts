import type { SignupErrors, SignupField } from './signupForm';

/**
 * What the server's answer to a sign-up means. Pure.
 * - `created`: the account exists.
 * - `fields`: refused, and each reason belongs to a field.
 * - `agreements`: the Terms or the Privacy Policy changed since the app loaded them; they have to be accepted again.
 * - `refused`: refused for a reason no field explains (too many tries, a country that closed). Nothing was created.
 * - `unknown`: no answer, or the server failed part-way. The account may exist, so this is never shown as a failure.
 */
export type SignupOutcome =
  | { kind: 'created' }
  | { kind: 'fields'; errors: SignupErrors; message?: string }
  | { kind: 'agreements'; message: string }
  | { kind: 'refused'; message: string }
  | { kind: 'unknown' };

const FALLBACK_REFUSAL = 'We could not create your account. Check your details and try again.';

/** Validation messages start with the property's name, or with the words the server uses for it. First match wins. */
const FIELD_OF_MESSAGE: readonly (readonly [RegExp, SignupField])[] = [
  [/^(confirmPassword\b|passwords do not match)/i, 'confirmPassword'],
  [/^password\b/i, 'password'],
  [/^(fullName\b|full name\b|enter your first and last name)/i, 'fullName'],
  [/^(phone\b|this phone number|enter your phone number)/i, 'phone'],
  [/^email\b/i, 'email'],
  [/^invitationCode\b/i, 'invitationCode'],
];

/** class-validator's own wording quotes the property ("email must be an email"); people get a plain sentence instead. */
const PLAIN_WORDING: Partial<Record<SignupField, string>> = {
  fullName: 'Enter your full name, at least two names.',
  phone: 'Enter a valid phone number.',
  email: 'Enter a full email address, like emma@example.com.',
  invitationCode: 'Check the invitation code, or leave it empty.',
  password: 'Use 8 to 72 characters, with a letter and a number.',
  confirmPassword: "Passwords don't match. Type the same password again.",
};
const TECHNICAL = /^(fullName|phone|email|invitationCode|password|confirmPassword) (must|should|can|is required)\b|^passwords do not match/;

function sentence(message: string): string {
  const text = message.trim();
  const capitalised = text.charAt(0).toUpperCase() + text.slice(1);
  return /[.!?]$/.test(capitalised) ? capitalised : `${capitalised}.`;
}

function messagesOf(body: unknown): string[] {
  if (typeof body !== 'object' || body === null || !('message' in body)) return [];
  const { message } = body;
  const list: unknown[] = Array.isArray(message) ? message : [message];
  return list.filter((item): item is string => typeof item === 'string' && item.trim() !== '');
}

export function readSignupReply(status: number, body: unknown): SignupOutcome {
  const messages = messagesOf(body);
  if (status >= 200 && status < 300) {
    // A 2xx without the new user is not this server's answer (a captive portal, a proxy page)
    const hasUser = typeof body === 'object' && body !== null && 'user' in body && Boolean(body.user);
    return hasUser ? { kind: 'created' } : { kind: 'unknown' };
  }
  // The server's own 503 means it wrote nothing and says to try again; any other 5xx (or a bare one) may have gone through
  if (status === 503 && messages.length > 0) return { kind: 'refused', message: sentence(messages[0]) };
  if (status >= 500 || status === 408) return { kind: 'unknown' };

  const agreements = messages.find((message) => /terms and conditions or privacy policy|^(terms|privacy)Version\b/i.test(message));
  if (agreements !== undefined) {
    return {
      kind: 'agreements',
      message: 'The Terms and Conditions or the Privacy Policy have been updated. Read them and accept them again to continue.',
    };
  }

  const errors: SignupErrors = {};
  const unexplained: string[] = [];
  for (const message of messages) {
    const field = status === 429 ? undefined : FIELD_OF_MESSAGE.find(([pattern]) => pattern.test(message))?.[1];
    if (field === undefined) unexplained.push(sentence(message));
    else errors[field] ??= (TECHNICAL.test(message) ? PLAIN_WORDING[field] : undefined) ?? sentence(message);
  }
  if (Object.keys(errors).length > 0) return { kind: 'fields', errors, message: unexplained[0] };
  return { kind: 'refused', message: unexplained[0] ?? FALLBACK_REFUSAL };
}

export interface AgreementVersions {
  termsVersion: string;
  privacyVersion: string;
}

/** The versions in force, from `GET /platform/settings`; null when the server does not name both. Never a guess. */
export function readAgreementVersions(settings: unknown): AgreementVersions | null {
  if (typeof settings !== 'object' || settings === null) return null;
  if (!('termsVersion' in settings) || !('privacyVersion' in settings)) return null;
  const { termsVersion, privacyVersion } = settings;
  return typeof termsVersion === 'string' && termsVersion !== '' && typeof privacyVersion === 'string' && privacyVersion !== ''
    ? { termsVersion, privacyVersion }
    : null;
}
