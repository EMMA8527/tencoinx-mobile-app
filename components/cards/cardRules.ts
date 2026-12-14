import type {
  CardKind,
  CardRequestStatus,
  CardStatus,
  CardSummary,
  DeliveryCountry,
  Money,
  NetworkOption,
  SavedAddress,
} from './types';

/**
 * The card screens' rules, as pure functions: what an action may do and why not, which network stays selected, whether
 * a funding amount fits, whether an address is complete. No React, no network. Amounts are decimal strings and are
 * compared by the caller's `order` (the app's `compareAmounts`), so no float ever touches a charged figure.
 */

export const OFFLINE_REASON = "You're offline.";

export type Availability = { enabled: true } | { enabled: false; reason: string };

const ENABLED: Availability = { enabled: true };
const off = (reason: string): Availability => ({ enabled: false, reason });

// -- Actions on a card ---------------------------------------------------------------------------------------------

export type CardAction = 'fund' | 'withdraw' | 'freeze' | 'copy';

export interface ActionContext {
  card: Pick<CardSummary, 'status'>;
  offline: boolean;
  /** Identity verified (the app's KYC state). */
  verified: boolean;
  /** The card's balance as a decimal string, or null while it is unknown (not loaded, or failed). */
  balance: string | null;
}

/** True when the string has a non-zero digit: "0.00" has no funds. */
export const hasFunds = (amount: string): boolean => /[1-9]/.test(amount);

const FROZEN_REASON = 'This card is frozen. Unfreeze it first.';

/** What a card action may do now, or why not. The first reason that applies is the one shown. */
export function actionAvailability(action: CardAction, context: ActionContext): Availability {
  const { card, offline, verified, balance } = context;
  if (offline) return off(OFFLINE_REASON);
  switch (action) {
    case 'freeze':
      return ENABLED;
    case 'fund':
      if (card.status === 'frozen') return off(FROZEN_REASON);
      return verified ? ENABLED : off('Verify your identity to fund a card.');
    case 'withdraw':
      if (card.status === 'frozen') return off(FROZEN_REASON);
      return balance !== null && !hasFunds(balance) ? off('Nothing to withdraw yet.') : ENABLED;
    case 'copy':
      return card.status === 'frozen' ? off(FROZEN_REASON) : ENABLED;
  }
}

export type ManageItem = 'details' | 'pin' | 'limits' | 'security';

/** "Card PIN" stays in the list on a virtual card so the list never jumps between cards; it says why it is off. */
export function manageAvailability(item: ManageItem, context: { kind: CardKind; offline: boolean }): Availability {
  switch (item) {
    case 'pin':
      return context.kind === 'physical' ? ENABLED : off('Physical cards only.');
    case 'details':
      return context.offline ? off(OFFLINE_REASON) : ENABLED;
    case 'limits':
    case 'security':
      return ENABLED;
  }
}

export interface StatusWords {
  label: string;
  tone: 'success' | 'neutral';
}

export function cardStatusWords(status: CardStatus): StatusWords {
  switch (status) {
    case 'active':
      return { label: 'Active', tone: 'success' };
    case 'frozen':
      return { label: 'Frozen', tone: 'neutral' };
  }
}

export interface RequestStatusWords {
  label: string;
  tone: 'warning' | 'danger';
}

export function requestStatusWords(status: CardRequestStatus): RequestStatusWords {
  switch (status) {
    case 'under_review':
      return { label: 'Under review', tone: 'warning' };
    case 'on_its_way':
      return { label: 'On its way', tone: 'warning' };
    case 'declined':
      return { label: 'Declined', tone: 'danger' };
  }
}

export function kindLabel(kind: CardKind): string {
  return kind === 'virtual' ? 'Virtual card' : 'Physical card';
}

/** The carousel's position after the list changed length (a card left, or the list reloaded). */
export function clampIndex(index: number, length: number): number {
  if (length <= 0) return 0;
  return Math.min(Math.max(index, 0), length - 1);
}

/**
 * Which card a horizontal scroll has settled on. Cards snap every `interval` points, but the last one can sit short of
 * its snap point (the list ends first), so reaching the end always means the last card.
 */
export function indexAtOffset(offset: number, interval: number, count: number, contentWidth: number, viewportWidth: number): number {
  if (count <= 0 || interval <= 0) return 0;
  if (offset >= contentWidth - viewportWidth - 1) return count - 1;
  return clampIndex(Math.round(offset / interval), count);
}

// -- Choosing a network --------------------------------------------------------------------------------------------

export interface NetworkChoice {
  id: string | null;
  /** The earlier choice became unavailable and this one replaced it: tell the user. */
  moved: boolean;
}

/** Keeps the selected network when it can still be chosen, else moves to the first one that can. */
export function reconcileNetwork(networks: readonly NetworkOption[], selected: string | null): NetworkChoice {
  const current = networks.find((network) => network.id === selected);
  if (current !== undefined && current.unavailableReason === null) return { id: current.id, moved: false };
  const first = networks.find((network) => network.unavailableReason === null);
  return { id: first?.id ?? null, moved: selected !== null && first !== undefined };
}

// -- Funding amount ------------------------------------------------------------------------------------------------

export type FundingProblem =
  | { kind: 'empty' }
  | { kind: 'below_min'; min: Money }
  | { kind: 'above_balance'; available: Money }
  | { kind: 'above_max'; max: Money };

export interface FundingRules {
  min: Money;
  max: Money;
  available: Money;
}

export type AmountOrder = (a: string, b: string) => -1 | 0 | 1;

/**
 * The first rule the amount breaks, or null. The server checks again; this only saves a round trip.
 * A bound in another currency than the amount is skipped (never compare two currencies): the server decides.
 * `amount` is a canonical decimal string.
 */
export function checkFundingAmount(amount: string, currency: string, rules: FundingRules, order: AmountOrder): FundingProblem | null {
  if (!hasFunds(amount)) return { kind: 'empty' };
  const comparable = (bound: Money): boolean => bound.currency === currency;
  if (comparable(rules.min) && order(amount, rules.min.amount) < 0) return { kind: 'below_min', min: rules.min };
  if (comparable(rules.available) && order(amount, rules.available.amount) > 0) {
    return { kind: 'above_balance', available: rules.available };
  }
  if (comparable(rules.max) && order(amount, rules.max.amount) > 0) return { kind: 'above_max', max: rules.max };
  return null;
}

/** Same draft, same string: the key a quote is cached under and an idempotency key is tied to. */
export function draftSignature(parts: readonly string[]): string {
  return parts.join('|');
}

// -- Delivery address ----------------------------------------------------------------------------------------------

export interface DeliveryForm {
  /** As typed: spaces and a leading zero are allowed. */
  phone: string;
  countryCode: string | null;
  state: string | null;
  city: string | null;
  street: string;
}

export type DeliveryField = 'phone' | 'country' | 'state' | 'city' | 'street';
export type DeliveryErrors = Partial<Record<DeliveryField, string>>;

/** The courier needs the street and the area; the server's own minimum is looser, and it has the final say. */
export const MIN_STREET_LENGTH = 10;
export const MAX_STREET_LENGTH = 200;

/** Digits only, spaces and dashes dropped, and one leading zero (the trunk prefix) dropped. Null when anything else is in it. */
export function nationalDigits(typed: string): string | null {
  const compact = typed.replace(/[\s-]/g, '');
  if (!/^\d*$/.test(compact)) return null;
  return compact.replace(/^0/, '');
}

/** What is wrong with each field, in plain words and with the country's own figures. Empty when the form is complete. */
export function validateDeliveryForm(form: DeliveryForm, country: DeliveryCountry | null): DeliveryErrors {
  const errors: DeliveryErrors = {};

  if (country === null) {
    errors.country = 'Choose a country.';
  } else if (country.unavailableReason !== null) {
    errors.country = country.unavailableReason;
  }

  const digits = nationalDigits(form.phone);
  const dial = country?.dialCode ?? '';
  if (form.phone.trim() === '') errors.phone = 'Enter your phone number.';
  else if (digits === null) errors.phone = 'Use digits only.';
  else if (country !== null && digits.length !== country.nationalNumberLength) {
    errors.phone = `Enter all ${country.nationalNumberLength} digits after ${dial}.`;
  }

  if (country !== null) {
    if (form.state === null) errors.state = `Choose a state in ${country.name}.`;
    else if (form.city === null) errors.city = `Choose a city or LGA in ${form.state}.`;
  }

  const street = form.street.trim();
  if (street.length < MIN_STREET_LENGTH) errors.street = 'Add the street and area so the courier can find you.';
  else if (street.length > MAX_STREET_LENGTH) errors.street = `Use ${MAX_STREET_LENGTH} characters or fewer.`;

  return errors;
}

/** The first field with an error, top to bottom, so focus lands where the form needs attention. */
export function firstInvalid(errors: DeliveryErrors): DeliveryField | null {
  const order: readonly DeliveryField[] = ['phone', 'country', 'state', 'city', 'street'];
  return order.find((field) => errors[field] !== undefined) ?? null;
}

// -- What GET /user/me already knows --------------------------------------------------------------------------------

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const text = (value: unknown): string | null => (typeof value === 'string' && value.trim() !== '' ? value.trim() : null);

/** The verified name first, then the name the user typed. One full name, never split. */
export function readHolderName(me: unknown): string {
  if (!isRecord(me)) return '';
  return text(me.verifiedName) ?? text(me.fullName) ?? '';
}

/** "2348012345678" with dial "+234" gives "8012345678"; "08012345678" gives "8012345678". Null when it is another country's number. */
export function nationalNumberOf(phone: string, dialCode: string, nationalLength: number): string | null {
  const digits = phone.replace(/\D/g, '');
  const dial = dialCode.replace(/\D/g, '');
  const national = digits.startsWith(dial) ? digits.slice(dial.length) : digits.replace(/^0/, '');
  return national.length === nationalLength ? national : null;
}

/**
 * The address the user saved earlier. The backend stamps `addressDeclaredAt` only when the user typed one themselves:
 * without it the columns hold sign-up filler ("--"), which is no address, so nothing is offered.
 */
export function readSavedAddress(me: unknown): SavedAddress | null {
  if (!isRecord(me) || !isRecord(me.profile)) return null;
  const { profile } = me;
  if (text(profile.addressDeclaredAt) === null) return null;
  const street = text(profile.address);
  const city = text(profile.city);
  const state = text(profile.state);
  if (street === null || city === null || state === null) return null;
  return { country: text(profile.country), state, city, street };
}

/** The phone number on the account, as typed digits. */
export function readPhone(me: unknown): string | null {
  return isRecord(me) ? text(me.phone) : null;
}
