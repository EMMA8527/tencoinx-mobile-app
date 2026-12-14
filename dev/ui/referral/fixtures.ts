/**
 * Dev only: sample referral data for screenshots. The app never imports this; the temporary route
 * `dev/ui/routes/referral/zz-dev.tsx` feeds it to the live screens through `ReferralApiProvider`. The figures are examples
 * (the design's own), not data and not rules.
 */
import type {
  CommissionEntry,
  FriendFilter,
  Money,
  Page,
  PageQuery,
  ReferralApi,
  ReferralFriend,
  ReferralSummary,
  WithdrawalEntry,
  WithdrawalQuote,
  WithdrawalReceipt,
  WithdrawalRequest,
} from '@/components/referral/api';

export type Scenario =
  | 'ready'
  | 'empty'
  | 'loading'
  | 'error'
  | 'offline'
  | 'below-minimum'
  | 'unverified'
  | 'paused'
  | 'friends-paged'
  | 'friends-error-page'
  | 'withdraw-sent'
  | 'withdraw-pending'
  | 'withdraw-unknown'
  | 'withdraw-wrong-pin'
  | 'quote-error';

const naira = (amount: string): Money => ({ amount, currency: 'NGN' });
const day = (daysAgo: number): string => new Date(Date.now() - daysAgo * 86_400_000 - 3_600_000).toISOString();

const SUMMARY: ReferralSummary = {
  code: 'TX8246',
  link: 'https://tencoinx.com/ref/TX8246',
  commissionRatePercent: '20',
  commissionsPerFriend: 5,
  friendsLimit: null,
  friendsInvited: 12,
  activeReferrals: 8,
  totalEarned: naira('56400.00'),
  pending: naira('12300.00'),
  available: naira('44100.00'),
  minimumWithdrawal: naira('5000.00'),
  amountDecimals: 2,
  withdrawal: { allowed: true },
  invitations: { allowed: true },
};

const EMPTY_SUMMARY: ReferralSummary = {
  ...SUMMARY,
  friendsInvited: 0,
  activeReferrals: 0,
  totalEarned: naira('0.00'),
  pending: naira('0.00'),
  available: naira('0.00'),
  withdrawal: { allowed: false, reason: 'nothing_available', message: 'Nothing to withdraw yet. Commissions show here once your friends trade.' },
};

function summaryFor(scenario: Scenario): ReferralSummary {
  switch (scenario) {
    case 'empty':
      return EMPTY_SUMMARY;
    case 'below-minimum':
      return {
        ...SUMMARY,
        available: naira('1200.00'),
        withdrawal: { allowed: false, reason: 'below_minimum', message: 'The minimum withdrawal is ₦5,000.00. You need ₦3,800.00 more.' },
      };
    case 'unverified':
      return { ...SUMMARY, withdrawal: { allowed: false, reason: 'not_verified', message: 'Verify your identity to withdraw.' } };
    case 'paused':
      return { ...SUMMARY, invitations: { allowed: false, message: 'Referral invitations are paused for now. Your earnings are not affected.' } };
    default:
      return SUMMARY;
  }
}

const FRIENDS: readonly ReferralFriend[] = [
  { id: 'f1', handle: '@ch***ma', joinedAt: day(2), commissionsEarned: 3, status: 'active' },
  { id: 'f2', handle: '@ib***im', joinedAt: day(6), commissionsEarned: 5, status: 'completed' },
  { id: 'f3', handle: '@fa***ed', joinedAt: day(1), commissionsEarned: 0, status: 'not_verified' },
  { id: 'f4', handle: '@ta***yo', joinedAt: day(9), commissionsEarned: 1, status: 'active' },
  { id: 'f5', handle: '@ng***zi', joinedAt: day(12), commissionsEarned: 2, status: 'active' },
  { id: 'f6', handle: '@oy***mi', joinedAt: day(16), commissionsEarned: 5, status: 'completed' },
  { id: 'f7', handle: '@ke***ne', joinedAt: day(20), commissionsEarned: 4, status: 'active' },
  { id: 'f8', handle: '@ad***ke', joinedAt: day(30), commissionsEarned: 2, status: 'active' },
  { id: 'f9', handle: '@mu***ra', joinedAt: day(40), commissionsEarned: 1, status: 'active' },
  { id: 'f10', handle: '@so***la', joinedAt: day(50), commissionsEarned: 5, status: 'completed' },
  { id: 'f11', handle: '@em***ka', joinedAt: day(60), commissionsEarned: 3, status: 'active' },
  { id: 'f12', handle: '@jo***hn', joinedAt: day(75), commissionsEarned: 1, status: 'unknown' },
];

const COMMISSIONS: readonly CommissionEntry[] = [
  { id: 'c1', friendHandle: '@ch***ma', eventNumber: 3, amount: naira('1200.00'), status: 'pending', occurredAt: day(2) },
  { id: 'c2', friendHandle: '@ib***im', eventNumber: 5, amount: naira('2400.00'), status: 'available', occurredAt: day(3) },
  { id: 'c3', friendHandle: '@ta***yo', eventNumber: 1, amount: naira('800.00'), status: 'available', occurredAt: day(5) },
  { id: 'c4', friendHandle: '@ng***zi', eventNumber: 2, amount: naira('950.00'), status: 'reversed', occurredAt: day(6) },
];

const WITHDRAWALS: readonly WithdrawalEntry[] = [
  { id: 'w1', amount: naira('20000.00'), status: 'successful', requestedAt: day(1), message: null },
  { id: 'w2', amount: naira('10000.00'), status: 'pending', requestedAt: day(0.4), message: null },
  {
    id: 'w3',
    amount: naira('5000.00'),
    status: 'failed',
    requestedAt: day(4),
    message: "The payout didn't go through. The money is back in your available balance.",
  },
  {
    id: 'w4',
    amount: naira('8000.00'),
    status: 'reversed',
    requestedAt: day(8),
    message: 'The payout was returned. The money is back in your available balance.',
  },
];

const wait = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));
const never = (): Promise<never> => new Promise(() => undefined);

function page<T>(all: readonly T[], query: PageQuery, size: number): Page<T> {
  const start = query.cursor === null ? 0 : Number(query.cursor);
  const take = Math.min(query.limit, size);
  const items = all.slice(start, start + take);
  const next = start + take;
  return { items, nextCursor: next < all.length ? String(next) : null, total: all.length };
}

function friendsFor(scenario: Scenario, filter: FriendFilter): readonly ReferralFriend[] {
  if (scenario === 'empty') return [];
  if (filter === 'all') return FRIENDS;
  return FRIENDS.filter((friend) => friend.status === filter);
}

/** Cents-free sample maths for the dev quote: a flat ₦50.00 fee. The real figure comes from the server. */
function quoteFor(amount: Money): WithdrawalQuote {
  const [whole = '0'] = amount.amount.split('.');
  const receive = String(Math.max(0, Number(whole) - 50));
  return { amount, fee: naira('50.00'), receive: naira(`${receive}.00`), destination: 'Your naira wallet' };
}

export function createFixtureApi(scenario: Scenario): ReferralApi {
  // Failure scenarios break every read; the rest answer after a beat so the loading states are real
  const fail = (): Promise<never> | null => {
    if (scenario === 'loading') return never();
    if (scenario === 'offline') return wait(300).then(() => Promise.reject(new TypeError('Network request failed')));
    if (scenario === 'error') return wait(300).then(() => Promise.reject(new Error('Request failed: 500')));
    return null;
  };
  let pageFailed = false;

  return {
    getSummary: () => fail() ?? wait(250).then(() => summaryFor(scenario)),
    getFriends: (query) =>
      fail() ??
      wait(250).then(() => {
        // The second page of the list fails once, to show the inline Retry
        if (scenario === 'friends-error-page' && query.cursor !== null && !pageFailed) {
          pageFailed = true;
          return Promise.reject(new TypeError('Network request failed'));
        }
        const size = scenario === 'friends-paged' || scenario === 'friends-error-page' ? 7 : 20;
        return page(friendsFor(scenario, query.filter), query, size);
      }),
    getCommissions: (query) =>
      fail() ?? wait(250).then(() => page(scenario === 'empty' ? [] : COMMISSIONS, query, 20)),
    getWithdrawals: (query) =>
      fail() ?? wait(250).then(() => page(scenario === 'empty' ? [] : WITHDRAWALS, query, 20)),
    quoteWithdrawal: (amount) =>
      scenario === 'quote-error'
        ? wait(300).then(() => Promise.reject(Object.assign(new Error('Withdrawals are paused for maintenance.'), { status: 503 })))
        : wait(400).then(() => quoteFor(amount)),
    withdraw: async (request: WithdrawalRequest): Promise<WithdrawalReceipt> => {
      await wait(900);
      if (scenario === 'withdraw-unknown') throw new TypeError('Network request failed');
      if (scenario === 'withdraw-wrong-pin' && request.pin !== '1234') {
        throw Object.assign(new Error('Incorrect transaction PIN'), { status: 400 });
      }
      const quote = quoteFor(request.amount);
      return {
        id: `WDR-${request.idempotencyKey.slice(0, 8).toUpperCase()}`,
        status: scenario === 'withdraw-pending' ? 'pending' : 'successful',
        amount: quote.amount,
        fee: quote.fee,
        receive: quote.receive,
        message: null,
      };
    },
  };
}
