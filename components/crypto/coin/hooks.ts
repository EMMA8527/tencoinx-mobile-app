import { useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useApi } from '@/contexts/ApiContext';
import { useCryptoApi } from '@/contexts/app/CryptoApiContext';
import { api } from '@/services/api';
import { stripTestPrefix } from '@/components/assets/holdings';
import { parseMarketCoin } from '@/utils/market';
import { findTickerRow, readCoinActivity, readSupply, type CoinActivity, type CoinSnapshot } from './coinData';

/** One raw ticker as the coin screen needs it. Null for the `{}` the server sends for an unknown coin, and for no positive price. */
const readCoinSnapshot = (raw: unknown): CoinSnapshot | null => {
  const coin = parseMarketCoin(raw);
  return coin ? { ...coin, ...readSupply(raw) } : null;
};

const TICKER_STALE_MS = 5 * 60 * 1000;
const ACTIVITY_STALE_MS = 30 * 1000;
/** The coin screen shows the latest few; the Transactions screen has the rest. */
export const ACTIVITY_LIMIT = 5;

export interface CoinSnapshotState {
  /** `null` while loading, and for a coin the server does not list. */
  coin: CoinSnapshot | null;
  /** First load, nothing cached. */
  isLoading: boolean;
  /** The lookup failed (network or server); an unknown coin is not an error. */
  error: unknown;
  refetch: () => Promise<unknown>;
}

/**
 * The ticker a link names, from the prices Home already fetched, else one `GET /market/tickers/:symbol`.
 * A wallet token with a test-network "R" prefix falls back to the ticker behind it.
 */
export function useCoinSnapshot(target: string): CoinSnapshotState {
  const { marketData, marketRefetch } = useApi();
  const candidates = useMemo(() => [...new Set([target, stripTestPrefix(target)])].filter((s) => s !== ''), [target]);

  const cached = useMemo(() => {
    for (const candidate of candidates) {
      const found = readCoinSnapshot(findTickerRow(marketData, candidate));
      if (found) return found;
    }
    return null;
  }, [marketData, candidates]);

  const query = useQuery({
    queryKey: ['api', 'market', 'coin-snapshot', candidates],
    enabled: candidates.length > 0 && cached === null,
    staleTime: TICKER_STALE_MS,
    queryFn: async (): Promise<CoinSnapshot | null> => {
      for (const symbol of candidates) {
        const res = await api.market.getTickerDetails(symbol, 'USD');
        const found = readCoinSnapshot(res?.data);
        if (found) return found;
      }
      return null;
    },
  });

  const { refetch } = query;
  const refetchAll = useCallback(
    () => Promise.allSettled([marketRefetch(), cached === null && candidates.length > 0 ? refetch() : null]),
    [marketRefetch, refetch, cached, candidates.length],
  );

  return {
    coin: cached ?? query.data ?? null,
    isLoading: cached === null && candidates.length > 0 && query.isLoading,
    error: cached === null ? query.error : null,
    refetch: refetchAll,
  };
}

export interface CoinActivityState {
  items: readonly CoinActivity[];
  isLoading: boolean;
  error: unknown;
  refetch: () => Promise<unknown>;
}

/**
 * The customer's latest transfers of one coin (`GET /crypto/transactions?tokenSymbol=`): deposits, receives, sends and
 * withdrawals. Buys and sells are kept in a separate list on the server and are not part of it.
 * The key sits under "crypto-transactions", so every money action that invalidates that list refreshes this one.
 */
export function useCoinActivity(tokenSymbol: string | null): CoinActivityState {
  const { getCryptoTransactions } = useCryptoApi();
  const query = useQuery({
    queryKey: ['api', 'crypto-transactions', 'coin', tokenSymbol],
    enabled: tokenSymbol !== null,
    staleTime: ACTIVITY_STALE_MS,
    queryFn: async (): Promise<CoinActivity[]> => {
      const data: unknown = await getCryptoTransactions({ limit: ACTIVITY_LIMIT, page: 1, tokenSymbol: tokenSymbol ?? undefined });
      return readCoinActivity(typeof data === 'object' && data !== null ? (data as { items?: unknown }).items : null);
    },
  });
  return {
    items: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}
