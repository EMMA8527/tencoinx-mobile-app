/**
 * The programme's facts and the words that state them (official policy, D-027: docs-referral-programme.md).
 * The rate and the limit are the server's; `POLICY_FACTS` is only what the policy itself fixes, for the places that
 * have no server answer (the "opening soon" screen and the rules before the summary arrives).
 * No imports, so `node --test components/referral/programme.test.ts` runs it as is.
 */

/** How many friends can be invited. The policy is silent on a cap, so `unstated` is a real third case. */
export type FriendsLimit =
  | { readonly kind: 'unstated' }
  | { readonly kind: 'unlimited' }
  | { readonly kind: 'capped'; readonly max: number };

export interface ProgrammeFacts {
  /** "20": percent of the eligible trading fee. */
  readonly ratePercent: string;
  /** Commission events per referred friend. */
  readonly perFriend: number;
  readonly friends: FriendsLimit;
}

/** Policy 3.1 and 3.2: 20% of the eligible trading fee, five commission events per referred friend. */
export const POLICY_FACTS: ProgrammeFacts = {
  ratePercent: '20',
  perFriend: 5,
  friends: { kind: 'unstated' },
};

export function friendsLimitFrom(limit: number | null): FriendsLimit {
  return limit === null ? { kind: 'unlimited' } : { kind: 'capped', max: limit };
}

/** 1 is "1st", 5 is "5th", 11 is "11th", 22 is "22nd". */
export function ordinal(n: number): string {
  const lastTwo = n % 100;
  if (lastTwo >= 11 && lastTwo <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

/** "3 of 5". */
export function progressText(earned: number, limit: number): string {
  return `${earned} of ${limit}`;
}

/** The value and label of the third fact, or null when nothing is known about a cap. */
export function friendsFact(limit: FriendsLimit): { value: string } | null {
  switch (limit.kind) {
    case 'unstated':
      return null;
    case 'unlimited':
      return { value: 'No limit' };
    case 'capped':
      return { value: String(limit.max) };
  }
}

export type RuleIcon = 'rate' | 'limit' | 'friends' | 'eligibility' | 'earnings' | 'withdrawal';

export interface RuleRow {
  readonly id: RuleIcon;
  readonly title: string;
  readonly body: string;
  /** The figure in the gold chip, for the rules that have one. */
  readonly chip?: string;
}

export interface StepCopy {
  readonly title: string;
  readonly description: string;
}

export interface RulesCopy {
  readonly intro: string;
  readonly steps: readonly StepCopy[];
  readonly rules: readonly RuleRow[];
  readonly exampleCaption: string;
  /** The policy's worked example (3.1). Only offered when the rate is the policy's, since its numbers depend on it. */
  readonly exampleSentence: string | null;
  readonly important: string;
  readonly finePrint: string;
}

const times = (n: number): string => (n === 1 ? '1 time' : `${n} times`);

/** Every sentence of the rules, from the facts. Each one restates the policy; none adds a promise. */
export function rulesCopy(facts: ProgrammeFacts): RulesCopy {
  const { ratePercent, perFriend } = facts;
  const last = ordinal(perFriend);

  const rules: RuleRow[] = [
    {
      id: 'rate',
      title: 'Commission rate',
      body: `You earn ${ratePercent}% of the trading fee on each eligible trade, not of the trade amount.`,
      chip: `${ratePercent}%`,
    },
    {
      id: 'limit',
      title: 'Commission limit',
      body: `You can earn a commission up to ${times(perFriend)} from each friend.`,
      chip: times(perFriend),
    },
  ];
  if (facts.friends.kind === 'unlimited') {
    rules.push({ id: 'friends', title: 'Friends you can invite', body: 'Invite as many friends as you like.', chip: 'No limit' });
  } else if (facts.friends.kind === 'capped') {
    rules.push({
      id: 'friends',
      title: 'Friends you can invite',
      body: `You can invite up to ${facts.friends.max} friends.`,
      chip: String(facts.friends.max),
    });
  }
  rules.push(
    {
      id: 'eligibility',
      title: 'Eligibility',
      body: 'A friend must sign up with your code, verify their identity and make eligible trades.',
    },
    {
      id: 'earnings',
      title: 'Earnings',
      body: 'Commissions are recorded in your referral wallet and become available to withdraw once they clear.',
    },
    {
      id: 'withdrawal',
      title: 'Withdrawal',
      body: 'Withdraw available earnings with the methods TENCOINX supports. Limits, a minimum and fees may apply.',
    },
  );

  return {
    intro: 'Understand how Refer & earn works, what you earn and the conditions that apply.',
    steps: [
      { title: 'Share your link', description: 'Send your code or link to a friend.' },
      { title: 'A friend joins', description: 'They sign up with your code and verify their identity.' },
      { title: 'They trade', description: 'Their eligible trades count.' },
      {
        title: `You earn ${ratePercent}%`,
        description: `You earn ${ratePercent}% of the trading fee, up to ${times(perFriend)} per friend.`,
      },
    ],
    rules,
    exampleCaption: 'For each friend you refer',
    exampleSentence:
      ratePercent === POLICY_FACTS.ratePercent
        ? 'For example, a $10.00 trading fee earns you $2.00. This is an illustration, not a guaranteed amount.'
        : null,
    important: `You earn ${ratePercent}% on the first ${perFriend} eligible commissions from each friend. After the ${last}, that friend no longer earns you commission. Your friend can keep using TENCOINX as normal.`,
    finePrint:
      "Taking part doesn't guarantee referral income. You earn commission only when a friend's eligible trades generate trading fees and the programme conditions are met. Cancelled, reversed or duplicate trades don't count.",
  };
}

/** One sentence under the headline. */
export function headlineSubtitle(facts: ProgrammeFacts): string {
  return `Earn ${facts.ratePercent}% of your friends' trading fees on the first ${facts.perFriend} eligible commissions from each friend.`;
}

/** The spoken rule of the commission track. */
export function trackLabel(facts: ProgrammeFacts): string {
  return `Commission per friend: 1st to ${ordinal(facts.perFriend)} commission, ${facts.ratePercent}% each; the ${ordinal(facts.perFriend + 1)} and after, no commission`;
}
