/**
 * What the card screens read and send. The shapes are the contract a card issuer integration has to meet
 * (see `cardsApi.ts`); none of it exists on the backend yet.
 *
 * Money is a decimal STRING with its currency ("1250.00"), never a number. Card number, expiry and CVV are not in this
 * file on purpose: they exist only after a PIN-gated reveal, so no list or summary type may carry them.
 */

export type CardKind = 'virtual' | 'physical';

/** Add the issuer's other states here: every `switch` over it is exhaustive, so the compiler lists what to handle. */
export type CardStatus = 'active' | 'frozen';

export interface Money {
  /** A plain decimal string: "1250.00". */
  amount: string;
  /** ISO 4217: "USD". */
  currency: string;
}

/** A card as the Cards tab lists it. Last four digits only. */
export interface CardSummary {
  id: string;
  kind: CardKind;
  /** The network as plain text: "Visa". */
  network: string;
  last4: string;
  /** The verified full name, exactly as the issuer prints it. */
  holderName: string;
  status: CardStatus;
}

/** The balance and limits of one card, fetched apart from the list so a failure here leaves the card on screen. */
export interface CardFigures {
  balance: Money;
  dailyLimit: Money;
  monthlyLimit: Money;
}

export type CardActivityStatus = 'completed' | 'pending' | 'declined';

export interface CardActivityItem {
  id: string;
  /** The merchant, or "Card funding", as the server names it. */
  title: string;
  /** `in`: money onto the card. `out`: money spent or taken off it. */
  direction: 'in' | 'out';
  amount: Money;
  status: CardActivityStatus;
  /** ISO 8601, UTC. */
  occurredAt: string;
}

export type CardRequestStatus = 'under_review' | 'on_its_way' | 'declined';

export interface CardRequest {
  id: string;
  kind: CardKind;
  network: string;
  status: CardRequestStatus;
  /** ISO 8601, UTC. */
  requestedAt: string;
  /** "2 to 5 business days", from the server. Null when the issuer gave none. */
  arrivalEstimate: string | null;
  /** Plain words, from the server. Set only when `status` is `declined`. */
  declineReason: string | null;
}

/** One line of the fee schedule, written by the server: `{ value: "$3.00", label: "Card creation" }`. */
export interface FeeItem {
  value: string;
  label: string;
}

export interface NetworkOption {
  id: string;
  /** "Visa". */
  name: string;
  /** Neutral and true ("Not available for USD cards"). Null when the network can be chosen. */
  unavailableReason: string | null;
}

export interface KindOption {
  kind: CardKind;
  unavailableReason: string | null;
}

export interface CurrencyOption {
  /** ISO 4217: "USD". */
  code: string;
  /** "US dollar". */
  name: string;
  networks: readonly NetworkOption[];
  kinds: readonly KindOption[];
}

export interface CountryOption {
  /** ISO 3166: "US". */
  code: string;
  name: string;
  currencies: readonly CurrencyOption[];
}

export interface CardRequestOptions {
  fees: readonly FeeItem[];
  /** Sentences about the fees the server wants shown under the strip. */
  feeNotes: readonly string[];
  /** Whether the user may request a card now. The issuer's own check, not the app's KYC state. */
  verified: boolean;
  countries: readonly CountryOption[];
  /** What the user can spend on a card. */
  availableBalance: Money;
  funding: {
    min: Money;
    max: Money;
    /** The amounts offered as one-tap choices, decimal strings. */
    quickAmounts: readonly string[];
    /** What the field starts with, a decimal string. Null starts it empty. */
    defaultAmount: string | null;
    /** A sentence on the funding fee: "A 1% funding fee applies to amounts above $100." */
    note: string | null;
  };
  terms: { version: string; url: string };
}

/** The choices that price a card. The server turns them into a quote. */
export interface CardRequestDraft {
  country: string;
  currency: string;
  network: string;
  kind: CardKind;
  /** A plain decimal string. */
  fundingAmount: string;
}

export interface QuoteLine {
  label: string;
  amount: Money;
}

/** The server's price. The app never adds these up. */
export interface CardQuote {
  lines: readonly QuoteLine[];
  total: Money;
  note: string | null;
}

export interface DeliveryState {
  name: string;
  /** Cities or local government areas. */
  cities: readonly string[];
}

export interface DeliveryCountry {
  code: string;
  name: string;
  /** With the plus: "+234". */
  dialCode: string;
  /** The flag glyph: "🇳🇬". */
  flag: string;
  /** Digits in the national number, so the form can check it before sending ("10"). */
  nationalNumberLength: number;
  /** "2 to 5 business days within Nigeria". */
  deliveryTime: string;
  /** Neutral and true. Null when the issuer delivers here. */
  unavailableReason: string | null;
  states: readonly DeliveryState[];
}

export interface DeliveryOptions {
  countries: readonly DeliveryCountry[];
}

export interface DeliveryAddress {
  /** Digits after the dial code. */
  phone: string;
  country: string;
  state: string;
  city: string;
  street: string;
  note: string;
  activationHelp: boolean;
}

/** What the app knows of an address the user saved before (from `GET /user/me`), as a starting point for the form. */
export interface SavedAddress {
  /** The country name the profile holds ("Nigeria"), when it has one. */
  country: string | null;
  state: string;
  city: string;
  street: string;
}

export interface CardSubmission {
  draft: CardRequestDraft;
  termsVersion: string;
  /** Present for a physical card only. */
  address: DeliveryAddress | null;
  /** One per attempt at the same request, so a retry can never charge twice. */
  idempotencyKey: string;
  /** The transaction PIN. Sent once, never stored or logged. */
  pin: string;
}

export interface CardSubmissionReceipt {
  id: string;
  kind: CardKind;
}
