/**
 * The referral contract the screens are built on, and the one recommended for the backend (D-027, policy section 6
 * to 9). Nothing here is implemented yet: the screens only ever talk to a `ReferralApi`, so they cannot show a number
 * the server did not send.
 *
 * Conventions for the implementation (the HTTP client the backend job will add):
 * - Money is `{ amount, currency }`: a plain decimal string ("44100.00") and an ISO-style code. Never a number, and
 *   two currencies are never added or compared. The server rounds; the app only groups and pads.
 * - A list is `{ items, nextCursor, total }`, newest first. `nextCursor` is null on the last page.
 * - Reject with an `Error` whose message is the server's own text for a 4xx (it is shown to the customer). Carry the
 *   HTTP code as `status` where there is one. A failure to get an answer (network, timeout, 5xx) must be a
 *   `TypeError`, an `AbortError` or an error with a 5xx `status`: the screens treat those as "outcome unknown".
 * - Every enum below must be mapped by the client: a value it does not know becomes the `unknown`/`other` member,
 *   never a cast.
 * - `withdraw` is idempotent on `idempotencyKey`: the same key and body returns the first result; a request refused
 *   with a 4xx must not consume the key. The PIN is checked on the server and is never stored or logged.
 * - The commission rate and the per-friend limit are enforced on the server (policy section 12); the app only shows them.
 */

/** A decimal-string amount in one currency. */
export interface Money {
  /** "1200.00": digits and at most one ".", no grouping, no sign. */
  readonly amount: string;
  /** "NGN", "USD", or a coin ticker. */
  readonly currency: string;
}

/** A page of a list. */
export interface Page<T> {
  readonly items: readonly T[];
  /** Pass back to get the next page; null when there is none. */
  readonly nextCursor: string | null;
  /** The size of the whole list for this query, so "Showing 7 of 12" is exact. */
  readonly total: number;
}

export interface PageQuery {
  /** Null for the first page. */
  readonly cursor: string | null;
  readonly limit: number;
}

/** Why a customer cannot do something right now, in the server's own words. */
export type Availability =
  | { readonly allowed: true }
  | { readonly allowed: false; readonly message: string };

/**
 * `not_verified` opens identity verification; the others only explain. The client maps any reason it does not know
 * (a limit reached, a withdrawal already pending, the programme paused) to `other` and keeps the server's message.
 */
export type WithdrawalBlockReason = 'not_verified' | 'below_minimum' | 'nothing_available' | 'other';

export type WithdrawalAvailability =
  | { readonly allowed: true }
  | { readonly allowed: false; readonly reason: WithdrawalBlockReason; readonly message: string };

export interface ReferralSummary {
  /** "TX8246" (policy 4.1). */
  readonly code: string;
  /** The full personal link, "https://tencoinx.com/ref/TX8246" (policy 4.2). It is what is copied and shared. */
  readonly link: string;
  /** "20": percent of the eligible trading fee (policy 3.1). */
  readonly commissionRatePercent: string;
  /** 5: commission events per referred friend (policy 3.2). */
  readonly commissionsPerFriend: number;
  /** How many friends can be invited; null means no limit. The policy is silent on this: it is the server's call. */
  readonly friendsLimit: number | null;
  readonly friendsInvited: number;
  /** Friends meeting the server's active-referral criteria (policy 6.2). */
  readonly activeReferrals: number;
  readonly totalEarned: Money;
  /** Calculated, not yet settled (policy 6.4). */
  readonly pending: Money;
  /** What can be withdrawn now. */
  readonly available: Money;
  readonly minimumWithdrawal: Money;
  /** Decimal places the wallet currency is shown and entered in: 2 for naira and dollars. */
  readonly amountDecimals: number;
  /** Whether Withdraw can be used, and if not, why (below the minimum, not verified, nothing available...). */
  readonly withdrawal: WithdrawalAvailability;
  /** Whether inviting is open (the programme paused, the account not eligible). */
  readonly invitations: Availability;
}

/**
 * The server's status for a referred friend. The app never works it out from the count.
 * `unknown` is what the client returns for a status it does not recognise: the row then shows a neutral
 * "Status unavailable" instead of guessing.
 */
export type FriendStatus = 'not_verified' | 'active' | 'completed' | 'unknown';

export interface ReferralFriend {
  readonly id: string;
  /** Masked by the server ("@ch***ma"): the app never receives a friend's name, phone or email. */
  readonly handle: string;
  /** ISO 8601, UTC. */
  readonly joinedAt: string;
  /** The friend's commission counter, 0 to `commissionsPerFriend` (policy 8.1). */
  readonly commissionsEarned: number;
  readonly status: FriendStatus;
}

/** Which friends to list. A friend who is not verified yet appears under `all` only. */
export type FriendFilter = 'all' | 'active' | 'completed';

export interface FriendsQuery extends PageQuery {
  readonly filter: FriendFilter;
}

export type CommissionStatus = 'pending' | 'available' | 'reversed';

/** One line of the commission ledger (policy 9). */
export interface CommissionEntry {
  readonly id: string;
  readonly friendHandle: string;
  /** Which of the friend's commissions this is, 1 to `commissionsPerFriend`. */
  readonly eventNumber: number;
  readonly amount: Money;
  readonly status: CommissionStatus;
  /** ISO 8601, UTC: when the commission was calculated. */
  readonly occurredAt: string;
}

export type WithdrawalStatus = 'successful' | 'pending' | 'failed' | 'reversed';

export interface WithdrawalEntry {
  readonly id: string;
  /** What left the referral wallet. */
  readonly amount: Money;
  readonly status: WithdrawalStatus;
  /** ISO 8601, UTC. */
  readonly requestedAt: string;
  /** The server's plain-words reason and where the money is, for `failed` and `reversed`. */
  readonly message: string | null;
}

/** What a withdrawal of `amount` would cost and deliver, from the server (policy 7.3: processing fees apply). */
export interface WithdrawalQuote {
  readonly amount: Money;
  readonly fee: Money;
  /** What arrives. */
  readonly receive: Money;
  /** Where it goes, in the server's plain words ("Your naira wallet"). Null when the server names none. */
  readonly destination: string | null;
}

export interface WithdrawalRequest {
  readonly amount: Money;
  /** The transaction PIN. Held in memory for this call only. */
  readonly pin: string;
  /** One per withdrawal attempt; reused when the same attempt is retried. */
  readonly idempotencyKey: string;
}

export interface WithdrawalReceipt {
  readonly id: string;
  /** `pending` until the payout settles. */
  readonly status: 'successful' | 'pending';
  readonly amount: Money;
  readonly fee: Money;
  readonly receive: Money;
  /** The server's one sentence on what happens next, if it has one. */
  readonly message: string | null;
}

export interface ReferralApi {
  getSummary(): Promise<ReferralSummary>;
  /** Newest first by joined date. */
  getFriends(query: FriendsQuery): Promise<Page<ReferralFriend>>;
  /** The commission ledger, newest first. */
  getCommissions(query: PageQuery): Promise<Page<CommissionEntry>>;
  /** Withdrawal history, newest first. */
  getWithdrawals(query: PageQuery): Promise<Page<WithdrawalEntry>>;
  /** Moves no money. */
  quoteWithdrawal(amount: Money): Promise<WithdrawalQuote>;
  /** Moves money. See the conventions at the top of this file. */
  withdraw(request: WithdrawalRequest): Promise<WithdrawalReceipt>;
}
