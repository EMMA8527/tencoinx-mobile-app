import type {
  CardActivityItem,
  CardFigures,
  CardQuote,
  CardRequest,
  CardRequestDraft,
  CardRequestOptions,
  CardSubmission,
  CardSubmissionReceipt,
  CardSummary,
  DeliveryAddress,
  DeliveryOptions,
} from './types';

/**
 * Everything the card screens ask of an issuer integration. There is no implementation in the app: with no card
 * partner and no backend, the screens show their error state until one is installed with `installCardsApi`.
 *
 * Rules every implementation keeps:
 * - Rejections carry the server's own message (4xx); a lost connection or a 5xx rejects without one (`requestOutcome`).
 * - The card number, expiry and CVV are not here. A later reveal call returns them only after a PIN check, and its
 *   result is never cached or logged.
 * - Prices come from the server (`quoteRequest`); the app never adds fees.
 */
export interface CardsApi {
  /** The user's cards, newest first. Last four digits only. */
  listCards(): Promise<readonly CardSummary[]>;
  /** The balance and limits of one card. */
  getFigures(cardId: string): Promise<CardFigures>;
  /** Recent card activity, newest first. */
  listActivity(cardId: string): Promise<readonly CardActivityItem[]>;
  /** The user's card requests, newest first. */
  listRequests(): Promise<readonly CardRequest[]>;
  /** Takes effect at once on the server. Resolves with the card as the server now has it. */
  setFrozen(cardId: string, frozen: boolean): Promise<CardSummary>;

  getRequestOptions(): Promise<CardRequestOptions>;
  /** Prices a request. Rejects with the server's reason when the amount or the choices are not allowed (422). */
  quoteRequest(draft: CardRequestDraft): Promise<CardQuote>;
  getDeliveryOptions(): Promise<DeliveryOptions>;
  /** Saves the address to the user's profile, to be reused. Idempotent: saving the same address again changes nothing. */
  saveDeliveryAddress(address: DeliveryAddress): Promise<void>;
  /** Takes the money. Needs the PIN and an idempotency key; the same key never creates a second card. */
  submitRequest(submission: CardSubmission): Promise<CardSubmissionReceipt>;
}

/** Why a card screen has no data when the flag is on but nothing is wired. */
export class CardsUnavailableError extends Error {
  constructor() {
    super('Cards are not connected to an issuer.');
    this.name = 'CardsUnavailableError';
  }
}

let installed: CardsApi | null = null;

/** Wires the issuer integration, once, at app start. Pass `null` to remove it (tests, sign-out). */
export function installCardsApi(api: CardsApi | null): void {
  installed = api;
}

/** The wired integration, or a rejection the screens turn into their error state. */
export function requireCardsApi(): CardsApi {
  if (installed === null) throw new CardsUnavailableError();
  return installed;
}
