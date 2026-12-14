/**
 * The sign-up form's values and rules. Pure. The server decides (tencoinx-backend auth.dto.ts, SignupDto): these checks
 * only repeat the rules that cannot surprise anyone, so most mistakes are caught before the request. A phone number's
 * length depends on its country and is left to the server.
 */
export interface SignupValues {
  fullName: string;
  /** The national part, as typed. The calling code comes from the chosen country. */
  phone: string;
  email: string;
  invitationCode: string;
  password: string;
  confirmPassword: string;
  acceptedTerms: boolean;
  acceptedPrivacy: boolean;
}

/** In the order they appear on screen: the first one with an error gets the focus. */
export const SIGNUP_FIELDS = [
  'fullName',
  'phone',
  'email',
  'invitationCode',
  'password',
  'confirmPassword',
  'acceptedTerms',
  'acceptedPrivacy',
] as const satisfies readonly (keyof SignupValues)[];

export type SignupField = (typeof SIGNUP_FIELDS)[number];
export type SignupErrors = Partial<Record<SignupField, string>>;

export const EMPTY_SIGNUP: SignupValues = {
  fullName: '',
  phone: '',
  email: '',
  invitationCode: '',
  password: '',
  confirmPassword: '',
  acceptedTerms: false,
  acceptedPrivacy: false,
};

export const FULL_NAME_MAX = 100;
export const EMAIL_MAX = 254;
export const PASSWORD_MAX = 72;
export const INVITATION_CODE_MAX = 32;
const PASSWORD_MIN = 8;
const INVITATION_CODE_MIN = 3;
/** E.164: the calling code and the national number together. */
const PHONE_DIGITS_MIN = 7;
const PHONE_DIGITS_MAX = 15;

/** One space between words, none around them: the form the server stores. */
export function normalizeFullName(value: string): string {
  return value.normalize('NFC').replace(/\s+/g, ' ').trim();
}

/**
 * The number to send: "+", the calling code and the typed digits. A number pasted with the country's own "+234" or "00234" keeps
 * one calling code. A trunk 0 ("0803...") is left for the server, which knows which countries use one.
 */
export function internationalPhone(callingCode: string, typed: string): string {
  const code = callingCode.replace(/\D/g, '');
  const trimmed = typed.trim();
  const digits = trimmed.replace(/\D/g, '');
  if (trimmed.startsWith('+') && digits.startsWith(code)) return `+${digits}`;
  if (digits.startsWith(`00${code}`)) return `+${digits.slice(2)}`;
  return `+${code}${digits}`;
}

export interface PasswordRule {
  id: 'length' | 'letter' | 'number';
  label: string;
  met: boolean;
}

/** The server's password rule, one line each, for the live checklist. */
export function passwordRules(password: string): PasswordRule[] {
  return [
    { id: 'length', label: '8 or more characters', met: password.length >= PASSWORD_MIN && password.length <= PASSWORD_MAX },
    { id: 'letter', label: 'A letter', met: /[A-Za-z]/.test(password) },
    { id: 'number', label: 'A number', met: /\d/.test(password) },
  ];
}

function fullNameError(value: string): string | undefined {
  const name = normalizeFullName(value);
  if (name === '') return 'Enter your full name.';
  if (name.length > FULL_NAME_MAX) return `Use ${FULL_NAME_MAX} characters or fewer.`;
  if (/\d/.test(name)) return 'Use letters only, as on your ID.';
  if (!name.includes(' ')) return 'Enter your full name, at least two names.';
  return undefined;
}

function phoneError(typed: string, callingCode: string): string | undefined {
  const national = typed.replace(/\D/g, '');
  if (national === '') return 'Enter your phone number.';
  if (typed.trim().startsWith('+') && !national.startsWith(callingCode.replace(/\D/g, ''))) {
    return 'This number is from another country. Change the country code first.';
  }
  const total = internationalPhone(callingCode, typed).length - 1;
  return total < PHONE_DIGITS_MIN || total > PHONE_DIGITS_MAX ? 'Check the number of digits in your phone number.' : undefined;
}

function emailError(value: string): string | undefined {
  const email = value.trim();
  if (email === '') return 'Enter your email address.';
  return email.length <= EMAIL_MAX && /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/.test(email)
    ? undefined
    : 'Enter a full email address, like emma@example.com.';
}

function invitationCodeError(value: string): string | undefined {
  const length = value.trim().length;
  if (length === 0) return undefined;
  return length < INVITATION_CODE_MIN || length > INVITATION_CODE_MAX
    ? `An invitation code has ${INVITATION_CODE_MIN} to ${INVITATION_CODE_MAX} characters.`
    : undefined;
}

function passwordError(password: string): string | undefined {
  if (password === '') return 'Create a password.';
  if (password.length > PASSWORD_MAX) return `Use ${PASSWORD_MAX} characters or fewer.`;
  return passwordRules(password).every((rule) => rule.met)
    ? undefined
    : 'Use 8 or more characters, with a letter and a number.';
}

/** What is wrong with one field, in words that say how to fix it. */
export function fieldError(field: SignupField, values: SignupValues, callingCode: string): string | undefined {
  switch (field) {
    case 'fullName':
      return fullNameError(values.fullName);
    case 'phone':
      return phoneError(values.phone, callingCode);
    case 'email':
      return emailError(values.email);
    case 'invitationCode':
      return invitationCodeError(values.invitationCode);
    case 'password':
      return passwordError(values.password);
    case 'confirmPassword':
      if (values.confirmPassword === '') return 'Type your password again.';
      return values.confirmPassword === values.password
        ? undefined
        : "Passwords don't match. Type the same password again.";
    case 'acceptedTerms':
      return values.acceptedTerms ? undefined : 'Accept the Terms and Conditions to continue.';
    case 'acceptedPrivacy':
      return values.acceptedPrivacy ? undefined : 'Accept the Privacy Policy to continue.';
  }
}

export function signupErrors(values: SignupValues, callingCode: string): SignupErrors {
  const errors: SignupErrors = {};
  for (const field of SIGNUP_FIELDS) {
    const error = fieldError(field, values, callingCode);
    if (error !== undefined) errors[field] = error;
  }
  return errors;
}

/** Whether every required field has something in it. Continue is dimmed until then; an unticked box is an error, not a gap. */
export function isFilledIn(values: SignupValues): boolean {
  return (
    values.fullName.trim() !== '' &&
    values.phone.trim() !== '' &&
    values.email.trim() !== '' &&
    values.password !== '' &&
    values.confirmPassword !== ''
  );
}
