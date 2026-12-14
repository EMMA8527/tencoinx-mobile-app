import { useCallback, useMemo } from 'react';
import { useInfiniteQuery, useQuery, useQueryClient, type InfiniteData, type UseInfiniteQueryResult, type UseQueryResult } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import type {
  CommissionEntry,
  FriendFilter,
  Money,
  Page,
  ReferralFriend,
  ReferralSummary,
  WithdrawalEntry,
  WithdrawalQuote,
} from './api';
import { useReferralApi } from './ReferralApiContext';
import { POLICY_FACTS, friendsLimitFrom, type ProgrammeFacts } from './programme';

/** Lists load this many at a time (the design's "Show more"). */
export const PAGE_SIZE = 20;
/** The Refer & earn screen previews this many friends. */
export const PREVIEW_FRIENDS = 3;

const STALE_MS = 30_000;
/** One quick retry, so a dropped connection shows its banner within seconds instead of after the default backoff. */
const RETRY = { retry: 1, retryDelay: 800 } as const;

/** Keys carry the signed-in user, so one person's referral figures are never shown to the next on the same phone. */
function useScope(): readonly ['referral', string] {
  const { user } = useAuth();
  return ['referral', user?.id ?? 'signed-out'];
}

/** `enabled: false` reads nothing: the rules screen asks only once the programme is live. */
export function useReferralSummary(enabled: boolean = true): UseQueryResult<ReferralSummary> {
  const api = useReferralApi();
  const scope = useScope();
  return useQuery({ queryKey: [...scope, 'summary'], queryFn: () => api.getSummary(), enabled, staleTime: STALE_MS, ...RETRY });
}

/** The programme's facts: the server's once the summary is in, the policy's fixed ones before that. */
export function useProgrammeFacts(summary: ReferralSummary | undefined): ProgrammeFacts {
  return useMemo(
    () =>
      summary
        ? {
            ratePercent: summary.commissionRatePercent,
            perFriend: summary.commissionsPerFriend,
            friends: friendsLimitFrom(summary.friendsLimit),
          }
        : POLICY_FACTS,
    [summary],
  );
}

/** A paged list, flattened. `total` is the server's count for the query. */
export interface PagedList<T> {
  readonly items: readonly T[];
  readonly total: number | null;
  readonly query: UseInfiniteQueryResult<InfiniteData<Page<T>, string | null>>;
}

/** Cursor paging, newest first: the next page is whatever the last one says it is. One place for all three lists. */
function usePaged<T>(
  key: readonly unknown[],
  fetchPage: (cursor: string | null) => Promise<Page<T>>,
  enabled: boolean = true,
): PagedList<T> {
  const query = useInfiniteQuery<Page<T>, Error, InfiniteData<Page<T>, string | null>, readonly unknown[], string | null>({
    queryKey: key,
    initialPageParam: null,
    queryFn: ({ pageParam }) => fetchPage(pageParam),
    getNextPageParam: (last) => last.nextCursor,
    enabled,
    staleTime: STALE_MS,
    ...RETRY,
  });
  const pages = query.data?.pages ?? [];
  const last = pages[pages.length - 1];
  return { items: pages.flatMap((page) => page.items), total: last ? last.total : null, query };
}

export function useFriends(filter: FriendFilter, limit: number = PAGE_SIZE): PagedList<ReferralFriend> {
  const api = useReferralApi();
  const scope = useScope();
  return usePaged([...scope, 'friends', filter, limit], (cursor) => api.getFriends({ filter, cursor, limit }));
}

export function useCommissions(enabled: boolean = true): PagedList<CommissionEntry> {
  const api = useReferralApi();
  const scope = useScope();
  return usePaged([...scope, 'commissions'], (cursor) => api.getCommissions({ cursor, limit: PAGE_SIZE }), enabled);
}

export function useWithdrawals(enabled: boolean = true): PagedList<WithdrawalEntry> {
  const api = useReferralApi();
  const scope = useScope();
  return usePaged([...scope, 'withdrawals'], (cursor) => api.getWithdrawals({ cursor, limit: PAGE_SIZE }), enabled);
}

/** The fee and what arrives for an amount. Runs only while `amount` is set, and never retries: the sheet offers Retry. */
export function useWithdrawalQuote(amount: Money | null): UseQueryResult<WithdrawalQuote> {
  const api = useReferralApi();
  const scope = useScope();
  return useQuery({
    queryKey: [...scope, 'quote', amount?.amount ?? '', amount?.currency ?? ''],
    queryFn: () => {
      if (!amount) throw new Error('No amount to quote.');
      return api.quoteWithdrawal(amount);
    },
    enabled: amount !== null,
    retry: false,
    // A quote is only good for the moment it was asked for
    staleTime: 0,
    gcTime: 0,
  });
}

/** After a withdrawal: the balance, the ledger and the history are all out of date. (A quote is asked for again, not reused.) */
export function useRefreshReferral(): () => Promise<void> {
  const queryClient = useQueryClient();
  const scope = useScope();
  return useCallback(
    () => queryClient.invalidateQueries({ queryKey: scope, predicate: (query) => query.queryKey[2] !== 'quote' }),
    [queryClient, scope],
  );
}
