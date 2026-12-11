/**
 * Sign-up form rules and the one place that turns the form into the API payload.
 * Pure on purpose (no React, no app imports) so it runs under `node --test`.
 *
 * Rules mirror the backend `SignupDto`: password 8 to 72 with a letter and a number; phone 7 to 20 digits including
 * the country code; invitation code 3 to 32 characters.
 */

export type SignupField =
  | 'fullName'
  | 'phone'
  | 'email'
  | 'username'
  | 'invitationCode'
  | 'password'
  | 'confirmPassword'
  | 'terms'
  | 'privacy';

export interface SignupFormValues {
  fullName: string;
  /** National number as typed, without the country code. */
  phone: string;
  email: string;
  /** TODO(D-013): goes away when the server generates the username. */
  username: string;
  invitationCode: string;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
  acceptPrivacy: boolean;
}

export type SignupErrors = Partial<Record<SignupField, string>>;

export const EMPTY_SIGNUP_FORM: SignupFormValues = {
  fullName: '',
  phone: '',
  email: '',
  username: '',
  invitationCode: '',
  password: '',
  confirmPassword: '',
  acceptTerms: false,
  acceptPrivacy: false,
};

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;
export const USERNAME_MIN = 4;
export const USERNAME_MAX = 20;

/** The backend allows 100 characters each for the first and the last name. */
const NAME_PART_MAX = 100;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).+$/;
const USERNAME_PATTERN = /^[a-zA-Z0-9_]+$/;

/** Fields the user must fill in, in the order they appear on the form. */
export const REQUIRED_FIELDS: readonly SignupField[] = [
  'fullName',
  'phone',
  'email',
  'username',
  'password',
  'confirmPassword',
  'terms',
  'privacy',
];

const FIELD_LABELS: Record<SignupField, string> = {
  fullName: 'full name',
  phone: 'phone number',
  email: 'email address',
  username: 'username',
  invitationCode: 'invitation code',
  password: 'password',
  confirmPassword: 'password confirmation',
  terms: 'Terms and Conditions',
  privacy: 'Privacy Policy',
};

/** Digits of the national number with the trunk "0" removed: people type 0803... for +234 803... */
export function nationalDigits(phone: string): string {
  return phone.replace(/\D/g, '').replace(/^0+/, '');
}

/** The country code and the national number as one string, e.g. "+2348031234567". */
export function fullPhoneNumber(phonePrefix: string, phone: string): string {
  return `${phonePrefix.trim()}${nationalDigits(phone)}`;
}

export function isFieldFilled(field: SignupField, values: SignupFormValues): boolean {
  switch (field) {
    case 'terms':
      return values.acceptTerms;
    case 'privacy':
      return values.acceptPrivacy;
    case 'phone':
      return nationalDigits(values.phone).length > 0;
    default:
      return values[field].trim().length > 0;
  }
}

/** Required fields that are still empty or unticked, in form order. Drives the dimmed Continue. */
export function missingRequiredFields(values: SignupFormValues): SignupField[] {
  return REQUIRED_FIELDS.filter((field) => !isFieldFilled(field, values));
}

/** "Fill in full name, email address and Privacy Policy to continue." */
export function describeMissing(fields: readonly SignupField[]): string {
  const names = fields.map((field) => FIELD_LABELS[field]);
  if (names.length === 0) return '';
  const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  return `Complete ${list} to continue.`;
}

/**
 * The error for one field, or undefined when it is fine. `phonePrefix` is the country code ("+234"); the backend
 * wants 7 to 20 digits in total.
 */
export function validateField(
  field: SignupField,
  values: SignupFormValues,
  phonePrefix: string,
): string | undefined {
  switch (field) {
    case 'fullName': {
      if (!values.fullName.trim()) return 'Enter your full name.';
      const { firstName, lastName } = splitFullName(values.fullName);
      // The API still takes a first and a last name (D-013), so one word cannot be sent honestly.
      if (!lastName) return 'Enter your first and last name, as they appear on your ID.';
      if (firstName.length > NAME_PART_MAX || lastName.length > NAME_PART_MAX) return 'That name is too long.';
      return undefined;
    }
    case 'phone': {
      const national = nationalDigits(values.phone);
      if (!national) return 'Enter your phone number.';
      const total = phonePrefix.replace(/\D/g, '').length + national.length;
      if (total < 7 || total > 20) return 'Enter a valid phone number for the selected country.';
      return undefined;
    }
    case 'email': {
      const email = values.email.trim();
      if (!email) return 'Enter your email address.';
      if (!EMAIL_PATTERN.test(email)) return 'Enter a full email address, like emma@example.com.';
      return undefined;
    }
    case 'username': {
      const username = values.username;
      if (!username.trim()) return 'Choose a username.';
      if (username.length < USERNAME_MIN) return `Use at least ${USERNAME_MIN} characters.`;
      if (!USERNAME_PATTERN.test(username)) return 'Use only letters, numbers and underscores.';
      return undefined;
    }
    case 'invitationCode': {
      const code = values.invitationCode.trim();
      if (code && code.length < 3) return 'Invitation codes have at least 3 characters. Check it, or leave it empty.';
      return undefined;
    }
    case 'password': {
      const password = values.password;
      if (!password) return 'Create a password.';
      if (password.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
      if (password.length > PASSWORD_MAX) return `Use at most ${PASSWORD_MAX} characters.`;
      if (!PASSWORD_PATTERN.test(password)) return 'Add at least one letter and one number.';
      return undefined;
    }
    case 'confirmPassword': {
      if (!values.confirmPassword) return 'Confirm your password.';
      if (values.confirmPassword !== values.password) return "Passwords don't match. Type the same password again.";
      return undefined;
    }
    case 'terms':
      return values.acceptTerms ? undefined : 'Accept the Terms and Conditions to continue.';
    case 'privacy':
      return values.acceptPrivacy ? undefined : 'Accept the Privacy Policy to continue.';
  }
}

const ALL_FIELDS: readonly SignupField[] = [
  'fullName',
  'phone',
  'email',
  'username',
  'invitationCode',
  'password',
  'confirmPassword',
  'terms',
  'privacy',
];

export function validateSignup(values: SignupFormValues, phonePrefix: string): SignupErrors {
  const errors: SignupErrors = {};
  for (const field of ALL_FIELDS) {
    const message = validateField(field, values, phonePrefix);
    if (message) errors[field] = message;
  }
  return errors;
}

/** First field with an error, in form order, so the screen can scroll to it. */
export function firstErrorField(errors: SignupErrors): SignupField | undefined {
  return ALL_FIELDS.find((field) => errors[field] !== undefined);
}

/**
 * Which field a server rejection is about, read from the message ("email already registered", "phone number already
 * registered", "username ..."). Null when the message is about something else; the screen then shows a banner only.
 */
export function fieldFromServerMessage(message: string): SignupField | null {
  const text = message.toLowerCase();
  if (text.includes('email')) return 'email';
  if (text.includes('phone')) return 'phone';
  if (text.includes('username')) return 'username';
  if (text.includes('invitation') || text.includes('referral')) return 'invitationCode';
  return null;
}

/** What `api.auth.signup` takes today (`SignupDto`). */
export interface SignupApiPayload {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  username: string;
  password: string;
  confirmPassword: string;
  country_id: string;
  invitationCode: string;
  pin: string;
  confirmPin: string;
}

export interface SignupSubmitContext {
  phonePrefix: string;
  countryId: string;
  pin: string;
  confirmPin: string;
}

/** Cuts at the first space: "Ada Grace Okafor" is "Ada" and "Grace Okafor". Temporary, see `toSignupPayload`. */
function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const [firstName = '', ...rest] = fullName.trim().split(/\s+/);
  return { firstName, lastName: rest.join(' ') };
}

/**
 * The only place the form meets the API's shape.
 *
 * TODO(D-013): the backend moves to one `fullName` and a server-generated `username`. Then this sends `fullName`,
 * the `username` field leaves the form, and the split below is deleted. Until then the API needs a first and a last
 * name, so the full name is cut at its first space: the first word is `firstName` and everything after it is
 * `lastName` ("Ada Grace Okafor" is "Ada" and "Grace Okafor"). The form already requires two words, so neither part
 * is ever invented.
 */
export function toSignupPayload(values: SignupFormValues, context: SignupSubmitContext): SignupApiPayload {
  const { firstName, lastName } = splitFullName(values.fullName);
  return {
    firstName,
    lastName,
    email: values.email.trim(),
    phone: fullPhoneNumber(context.phonePrefix, values.phone),
    username: values.username.trim().toLowerCase(),
    password: values.password,
    confirmPassword: values.confirmPassword,
    country_id: context.countryId,
    invitationCode: values.invitationCode.trim(),
    pin: context.pin,
    confirmPin: context.confirmPin,
  };
}
