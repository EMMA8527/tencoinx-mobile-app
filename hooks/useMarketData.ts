import { useMemo } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import type { MarketStat } from '@/components/ui/MarketStatCard';
import { mergeMarketCoins, parseMarketCoins, type MarketCoin } from '@/utils/market';

/** The backend caps a page at 100 coins. */
const UNIVERSE_LIMIT = 100;
/** Coins per page in the all-coins table. */
export const COINS_PAGE_SIZE = 20;
const STALE_MS = 60 * 1000;

const fetchCoins = async (start: number, limit: number): Promise<MarketCoin[]> => {
  const res = await api.market.getTickers({ start, limit });
  return parseMarketCoins(res?.data);
};

export interface MarketFeed<T> {
  data: T;
  /** First load, nothing cached. */
  isLoading: boolean;
  /** The last request failed. `data` keeps the last good copy, so show a banner above it. */
  error: unknown;
  /** When `data` was last fetched successfully, in epoch milliseconds (0 before the first success). */
  updatedAt: number;
  refetch: () => Promise<unknown>;
}

/**
 * The top 100 coins by market cap: one request, shared by every Markets screen from the same cache.
 * Top gainers, the Gainers and Losers lists and the watchlist prices are all built from it on the device.
 * Backend follow-up: server-side sort by period change, and a lookup by symbol for coins outside the top 100.
 */
export function useMarketUniverse(): MarketFeed<readonly MarketCoin[]> {
  const query = useQuery({
    queryKey: ['api', 'market', 'universe'],
    queryFn: () => fetchCoins(1, UNIVERSE_LIMIT),
    staleTime: STALE_MS,
    refetchInterval: 5 * 60 * 1000,
  });
  return {
    data: query.data ?? EMPTY,
    isLoading: query.isLoading,
    error: query.error,
    updatedAt: query.dataUpdatedAt,
    refetch: query.refetch,
  };
}

const EMPTY: readonly MarketCoin[] = [];

export interface MarketPages extends MarketFeed<readonly MarketCoin[]> {
  hasMore: boolean;
  isFetchingMore: boolean;
  loadMore: () => void;
}

/** The all-coins table, 20 at a time in market-cap order. Pages are merged without repeats. */
export function useMarketPages(): MarketPages {
  const query = useInfiniteQuery({
    queryKey: ['api', 'market', 'pages', COINS_PAGE_SIZE],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => fetchCoins(pageParam, COINS_PAGE_SIZE),
    // `start` is the 1-based rank to begin at. A page can come back short when unusable tickers were dropped,
    // so keep paging until one is empty (the list is thousands long) rather than stopping at the first short page.
    getNextPageParam: (lastPage, _allPages, lastPageParam) =>
      lastPage.length > 0 ? lastPageParam + COINS_PAGE_SIZE : undefined,
    staleTime: STALE_MS,
  });

  const coins = useMemo(
    () => (query.data?.pages ?? []).reduce<MarketCoin[]>((all, page) => mergeMarketCoins(all, page), []),
    [query.data],
  );

  return {
    data: coins,
    isLoading: query.isLoading,
    error: query.error,
    updatedAt: query.dataUpdatedAt,
    refetch: query.refetch,
    hasMore: query.hasNextPage,
    isFetchingMore: query.isFetchingNextPage,
    loadMore: () => {
      if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
    },
  };
}

/**
 * Market-wide stats (market cap, 24h volume, BTC dominance with a 24h change and a series).
 * The backend has no such endpoint yet, so this is `null` and the Markets screen hides the stat row.
 * Backend follow-up: a `GET /market/global` returning those figures; wire it here and the row appears.
 */
export function useMarketGlobalStats(): readonly MarketStat[] | null {
  return null;
}
