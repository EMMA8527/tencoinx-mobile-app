/**
 * The requests behind the history screens: one list per kind (paged, filtered by the server) and one transaction by
 * reference. Every answer is checked by `parse.ts` before a screen sees it.
 *
 * Query keys start with the keys the contexts already invalidate after a send, a withdrawal or a trade
 * (`['api', 'pay-transactions']`, `['api', 'crypto-transactions']`, `['api', 'trade-transactions']`), so a new
 * transaction refreshes these lists without any other change.
 */
import { useCallback, useMemo } from 'react';
import { useInfiniteQuery, useQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/services/api';
import { buildQuery, type Filters } from './filters';
import { mergePages } from './rows';
import {
  parseCryptoPage,
  parseCryptoTx,
  parseMoneyPage,
  parseMoneyTx,
  parseTradePage,
  UnreadableAnswerError,
} from './parse';
import type { MoneySummary, Tx, TxKind, TradeSummary } from './types';

const KEY_ROOT: Record<TxKind, string> = {
  money: 'pay-transactions',
  crypto: 'crypto-transactions',
  trade: 'trade-transactions',
};

/** Fresh enough that tabbing back to a list does not refetch it at once. Pulling down always does. */
const STALE_MS = 20_000;

export type Summary = { kind: 'money'; value: MoneySummary } | { kind: 'trade'; value: TradeSummary };

/** One page of any kind, normalised. */
export interface HistoryPage {
  items: readonly Tx[];
  page: number;
  totalPages: number;
  dropped: number;
  summary: Summary | null;
}

export class NotFoundError extends Error {
  readonly status = 404;

  constructor() {
    super('We could not find this transaction.');
    this.name = 'NotFoundError';
  }
}

/** True for an answer that will not change by asking again: the server refused it (4xx). */
function isRefusal(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || !('status' in error)) return false;
  return typeof error.status === 'number' && error.status >= 400 && error.status < 500;
}

/** One quick second try for a dropped connection or a 5xx, so a failure shows its banner within seconds. */
const retryOnce = (count: number, error: unknown): boolean => count < 1 && !isRefusal(error);

/** A 404 from the server, or the lookup that found nothing. */
export function isNotFound(error: unknown): boolean {
  if (error instanceof NotFoundError) return true;
  return typeof error === 'object' && error !== null && 'status' in error && error.status === 404;
}

/** `res.data` of a `{ data }` answer; anything else reads as nothing. */
function dataOf(response: unknown): unknown {
  return typeof response === 'object' && response !== null && 'data' in response ? response.data : undefined;
}

async function requireToken(getToken: () => Promise<string | null>): Promise<string> {
  const token = await getToken();
  if (!token) throw new Error('Please sign in again to see your transactions.');
  return token;
}

async function fetchPage(
  kind: TxKind,
  getToken: () => Promise<string | null>,
  filters: Filters,
  page: number,
): Promise<HistoryPage> {
  const token = await requireToken(getToken);
  const query = buildQuery(filters, page);
  switch (kind) {
    case 'money': {
      const parsed = parseMoneyPage(dataOf(await api.pay.getTransactions(token, query)));
      return { ...parsed, summary: parsed.summary ? { kind: 'money', value: parsed.summary } : null };
    }
    case 'crypto': {
      const parsed = parseCryptoPage(dataOf(await api.crypto.getTransactions(token, query)));
      return { ...parsed, summary: null };
    }
    case 'trade': {
      const parsed = parseTradePage(dataOf(await api.crypto.getTradeTransactions(token, query)));
      return { ...parsed, summary: parsed.summary ? { kind: 'trade', value: parsed.summary } : null };
    }
    default: {
      const unreachable: never = kind;
      throw new Error(`Unhandled kind ${String(unreachable)}`);
    }
  }
}

export interface HistoryFeed {
  /** Every row loaded so far, once each, newest first. */
  txs: readonly Tx[];
  /** The period's totals from the first page: the server's, for the whole period, whatever the filters. */
  summary: Summary | null;
  /** Rows the server sent that could not be read. */
  dropped: number;
  /** The first page is on its way and nothing is cached. */
  isLoading: boolean;
  /** A refresh is running. */
  isRefreshing: boolean;
  isFetchingMore: boolean;
  hasMore: boolean;
  /** The last request failed. Rows already loaded stay on screen under a banner. */
  error: unknown;
  /** The failure was while loading more, not the first page. */
  moreFailed: boolean;
  refresh: () => Promise<void>;
  loadMore: () => void;
}

export function useHistory(kind: TxKind, filters: Filters): HistoryFeed {
  const { getToken } = useAuth();
  const query = useInfiniteQuery({
    queryKey: ['api', KEY_ROOT[kind], 'list', filters.type, filters.status, filters.period, filters.search.trim()],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => fetchPage(kind, getToken, filters, pageParam),
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
    staleTime: STALE_MS,
    retry: retryOnce,
  });

  const pages = query.data?.pages;
  const txs = useMemo(() => mergePages(pages ?? []), [pages]);
  const { refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = query;

  const refresh = useCallback(async () => {
    await refetch();
  }, [refetch]);
  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  return {
    txs,
    summary: pages?.[0]?.summary ?? null,
    dropped: pages?.reduce((sum, page) => sum + page.dropped, 0) ?? 0,
    isLoading: query.isLoading,
    isRefreshing: query.isRefetching && !query.isFetchingNextPage,
    isFetchingMore: isFetchingNextPage,
    hasMore: hasNextPage,
    error: query.error,
    moreFailed: query.isFetchNextPageError,
    refresh,
    loadMore,
  };
}

// --------------------------------------------------------------------------------------------------------------------
// One transaction
// --------------------------------------------------------------------------------------------------------------------

async function fetchOne(kind: TxKind, getToken: () => Promise<string | null>, reference: string): Promise<Tx> {
  const token = await requireToken(getToken);
  switch (kind) {
    case 'money': {
      const tx = parseMoneyTx(dataOf(await api.pay.getTransaction(token, reference)));
      if (!tx) throw new UnreadableAnswerError('transaction');
      return tx;
    }
    case 'crypto': {
      const tx = parseCryptoTx(dataOf(await api.crypto.getTransaction(token, reference)));
      if (!tx) throw new UnreadableAnswerError('transaction');
      return tx;
    }
    case 'trade': {
      // The backend has no trade by reference yet (a sale has /crypto/sell/:reference, a buy has nothing), but the list
      // searches references: ask for it and take the exact match.
      const page = parseTradePage(dataOf(await api.crypto.getTradeTransactions(token, { search: reference, limit: 10 })));
      const found = page.items.find((item) => item.reference === reference);
      if (!found) throw new NotFoundError();
      return found;
    }
    default: {
      const unreachable: never = kind;
      throw new Error(`Unhandled kind ${String(unreachable)}`);
    }
  }
}

export interface TransactionFeed {
  tx: Tx | null;
  /** Nothing to show yet. */
  isLoading: boolean;
  isRefreshing: boolean;
  /** The last request failed. A copy from the list, if there was one, stays on screen under a banner. */
  error: unknown;
  refresh: () => Promise<void>;
}

/** A row the list already loaded, so a detail opens with something on screen while the latest copy is fetched. */
function useCachedRow(kind: TxKind, reference: string): { tx: Tx; updatedAt: number } | undefined {
  const queryClient = useQueryClient();
  return useMemo(() => {
    const lists = queryClient.getQueryCache().findAll({ queryKey: ['api', KEY_ROOT[kind], 'list'] });
    for (const list of lists) {
      const data = list.state.data as InfiniteData<HistoryPage> | undefined;
      for (const page of data?.pages ?? []) {
        const tx = page.items.find((item) => item.reference === reference);
        if (tx) return { tx, updatedAt: list.state.dataUpdatedAt };
      }
    }
    return undefined;
  }, [queryClient, kind, reference]);
}

export function useTransaction(kind: TxKind, reference: string): TransactionFeed {
  const { getToken } = useAuth();
  const cached = useCachedRow(kind, reference);
  const query = useQuery({
    queryKey: ['api', KEY_ROOT[kind], 'one', reference],
    queryFn: () => fetchOne(kind, getToken, reference),
    enabled: reference.length > 0,
    initialData: cached?.tx,
    initialDataUpdatedAt: cached?.updatedAt,
    retry: retryOnce,
  });
  const { refetch } = query;
  const refresh = useCallback(async () => {
    await refetch();
  }, [refetch]);

  return {
    tx: query.data ?? null,
    isLoading: query.isLoading,
    isRefreshing: query.isRefetching,
    error: query.error,
    refresh,
  };
}
