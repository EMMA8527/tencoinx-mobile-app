import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useCryptoApi } from '@/contexts/app/CryptoApiContext';
import { requestOutcome } from '@/components/ui/requestError';
import { useDepositWallet, useSendCoins } from '../transfer/useTransferData';
import { compareDecimals } from '../transfer/transferMath';
import { readSellQuote, type SellQuote } from './sale';
import { exactNumber } from './sellMath';
import { sellOptions, type SellOption } from './sellOptions';
import { useInView } from './useSalePolling';

const retryLostAnswer = (failures: number, error: unknown): boolean => failures < 1 && requestOutcome(error) === 'unknown';

/** What the customer can sell. `listed` is what the platform sells, for the empty state. */
export function useSellOptions() {
  const { sellTradeAssetsQuery } = useCryptoApi();
  const coins = useSendCoins();
  const assets = useQuery({
    queryKey: ['api', 'sell-trade-assets'],
    queryFn: () => sellTradeAssetsQuery(),
    staleTime: 60_000,
    refetchOnMount: 'always',
    retry: retryLostAnswer,
  });
  const listed = assets.data ?? [];
  const ready = assets.data !== undefined && !coins.isPending && !coins.isEmptyLoad;
  return {
    options: sellOptions(coins.coins, listed),
    listed,
    loading: !ready && !assets.error && !coins.error,
    error: assets.error ?? coins.error,
    retry: () => {
      void assets.refetch();
      void coins.refetch();
    },
  };
}

const SETTLE_MS = 800;

/** `value`, once it has stopped changing. */
function useSettled(value: string): string {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), SETTLE_MS);
    return () => clearTimeout(timer);
  }, [value]);
  return settled;
}

/** The server gives no expiry for a sale price: it is an estimate. So it is asked again often, and never used when old. */
const QUOTE_REFRESH_MS = 30_000;
export const QUOTE_MAX_AGE_MS = 60_000;

export interface SellQuoteState {
  quote: SellQuote | null;
  /** When the server gave it. */
  quotedAt: number;
  loading: boolean;
  error: unknown;
  /** Asks again now. Null when no price came. */
  refresh: () => Promise<SellQuote | null>;
}

/** The server's live price for this exact sale. Pass "" while the amount cannot be sold. */
export function useSellQuote(option: SellOption | null, amount: string): SellQuoteState {
  const { getTradeQuote } = useCryptoApi();
  const inView = useInView();
  const settled = useSettled(amount);
  const ready = option !== null && amount !== '' && settled === amount;

  const query = useQuery({
    queryKey: ['crypto-sell-quote', option?.symbol, option?.quoteNetwork, amount],
    queryFn: async (): Promise<SellQuote> => {
      const value = exactNumber(amount);
      if (!option || value === null) throw new Error('Enter an amount to get a price.');
      // No currency: the server prices in the wallet's own, and says which
      const answer: unknown = await getTradeQuote({
        action: 'sell',
        token: option.symbol,
        network: option.quoteNetwork,
        amount: value,
        amountType: 'crypto',
      });
      const quote = readSellQuote(answer, amount);
      if (!quote) throw Object.assign(new Error('Unreadable quote'), { status: 502 });
      return quote;
    },
    enabled: ready && inView,
    staleTime: 0,
    gcTime: 0,
    refetchInterval: ({ state }) => (state.error && requestOutcome(state.error) === 'rejected' ? false : QUOTE_REFRESH_MS),
    retry: retryLostAnswer,
  });

  const usable = ready && !query.isError;
  return {
    quote: usable ? (query.data ?? null) : null,
    quotedAt: query.dataUpdatedAt,
    loading: amount !== '' && (!ready || query.isPending || (query.isError && query.isFetching)),
    error: ready && query.isError && !query.isFetching ? query.error : null,
    refresh: async () => {
      const result = await query.refetch();
      return result.isSuccess ? result.data : null;
    },
  };
}

export type NetworkFee =
  | { kind: 'loading' }
  | { kind: 'known'; fee: string }
  /** Charged in another coin: the server refuses such a sale. */
  | { kind: 'other-coin'; feeToken: string }
  | { kind: 'unknown' };

/** Reads `GET /crypto/withdraw/estimate-fee`. That endpoint answers "0" for a fee it could not read, so 0 is unknown. */
function readFee(answer: unknown, symbol: string): NetworkFee {
  if (typeof answer !== 'object' || answer === null || !('feeExact' in answer) || !('feeToken' in answer)) {
    return { kind: 'unknown' };
  }
  const { feeExact, feeToken } = answer;
  if (typeof feeExact !== 'string' || typeof feeToken !== 'string' || compareDecimals(feeExact, '0') !== 1) {
    return { kind: 'unknown' };
  }
  return feeToken.toUpperCase() === symbol.toUpperCase() ? { kind: 'known', fee: feeExact } : { kind: 'other-coin', feeToken };
}

/**
 * About what the network will charge to move this coin. The server adds the real fee on top of the amount when the
 * sale is placed. The payout partner's address does not exist before that, so the customer's own address on the same
 * network stands in for it, and the figure is shown as an estimate.
 */
export function useNetworkFee(option: SellOption | null): NetworkFee {
  const { estimateWithdrawFee } = useCryptoApi();
  const wallet = useDepositWallet(option?.slug ?? null, option !== null);
  const address = wallet.data?.address ?? null;
  // An estimate needs an amount: the whole balance stands in while all of it is on its way out
  const estimateFor = option && (compareDecimals(option.available, '0') === 1 ? option.available : option.balance);
  const query = useQuery({
    queryKey: ['crypto-sell-fee', option?.symbol, option?.slug, estimateFor, address],
    queryFn: async () => {
      if (!option || !address || estimateFor === null) return null;
      const answer: unknown = await estimateWithdrawFee({
        token: option.symbol,
        chain: option.slug,
        address,
        amount: estimateFor,
      });
      return readFee(answer, option.symbol);
    },
    enabled: option !== null && address !== null,
    staleTime: 60_000,
    refetchInterval: 60_000,
    retry: retryLostAnswer,
  });
  if (query.data && !query.isError) return query.data;
  return wallet.isError || query.isError ? { kind: 'unknown' } : { kind: 'loading' };
}
