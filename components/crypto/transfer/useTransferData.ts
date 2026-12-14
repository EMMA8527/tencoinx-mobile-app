import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { useCryptoApi } from '@/contexts/app/CryptoApiContext';
import { requestOutcome } from '@/components/ui/requestError';
import { api } from '@/services/api';
import { needsIdentity } from '@/services/apiError';
import type { SendDetails } from './sendAttempts';
import { readDepositWallet, readReceiveCoins, readSendCoins, type DepositWallet } from './transferData';
import { readSendQuote, type SendQuote } from './transferMath';

/** One more try when no answer came; a refusal from the server is final. */
const retryLostAnswer = (failures: number, error: unknown): boolean => failures < 1 && requestOutcome(error) === 'unknown';

function useToken(): () => Promise<string> {
  const { getToken } = useAuth();
  return async () => {
    const token = await getToken();
    if (!token) throw new Error('Sign in again to continue.');
    return token;
  };
}

/**
 * The coins and networks the platform supports. It shares `CryptoApiContext`'s cache entry, and adds what the context
 * does not give: the error, and a refetch when the cached list is empty (the context caches [] before sign-in).
 */
export function useReceiveCoins() {
  const requireToken = useToken();
  const query = useQuery({
    queryKey: ['api', 'crypto-tokens-with-chains'],
    queryFn: async () => {
      const answer = await api.crypto.getTokensWithChains(await requireToken(), {});
      return answer?.data ?? [];
    },
    select: readReceiveCoins,
    staleTime: 10 * 60_000,
    refetchOnMount: (current) => (Array.isArray(current.state.data) && current.state.data.length > 0 ? true : 'always'),
    retry: retryLostAnswer,
  });
  const coins = query.data ?? [];
  return { ...query, coins, isEmptyLoad: coins.length === 0 && query.isFetching };
}

/** The customer's coins with a balance, by network. Read fresh each time the screen opens. */
export function useSendCoins() {
  const requireToken = useToken();
  const query = useQuery({
    queryKey: ['api', 'withdrawable-assets-query'],
    queryFn: async () => {
      const answer = await api.crypto.getWithdrawableAssets(await requireToken(), {});
      return answer?.data ?? [];
    },
    select: readSendCoins,
    refetchOnMount: 'always',
    refetchInterval: 60_000,
    retry: retryLostAnswer,
  });
  const coins = query.data ?? [];
  return { ...query, coins, isEmptyLoad: coins.length === 0 && query.isFetching };
}

/** The server's 503 while another request is still creating this wallet (`ensureWallet`). */
export const isWalletBeingMade = (error: unknown): boolean =>
  error instanceof Error && error.message.startsWith('Your wallet is still being set up');

const WALLET_RETRIES = 5;

/**
 * The customer's address on one network; the server creates the wallet on the first ask. Cached per network, so an
 * address can never be shown under a network it was not asked for.
 */
export function useDepositWallet(slug: string | null, enabled: boolean) {
  const { user, refreshUserProfile } = useAuth();
  const { getWalletDepositAddress } = useCryptoApi();
  return useQuery({
    queryKey: ['api', 'crypto-deposit-wallet', user?.id ?? null, slug],
    queryFn: async (): Promise<DepositWallet> => {
      let answer: unknown;
      try {
        answer = await getWalletDepositAddress(slug ?? '');
      } catch (error) {
        if (needsIdentity(error)) await refreshUserProfile();
        throw error;
      }
      const wallet = readDepositWallet(answer);
      // No address can also mean the identity is not verified: the profile says which, and the screens follow it
      if (!wallet) await refreshUserProfile();
      if (!wallet) throw new Error("This address isn't ready yet. Try again in a moment.");
      return wallet;
    },
    enabled: enabled && slug !== null,
    staleTime: 10 * 60_000,
    retry: (failures, error) => (isWalletBeingMade(error) ? failures < WALLET_RETRIES : retryLostAnswer(failures, error)),
    retryDelay: 3000,
  });
}

/** How long the form must stay unchanged before the fee is asked for. */
const QUOTE_DELAY_MS = 600;
const QUOTE_REFRESH_MS = 60_000;

/**
 * The server's fee estimate for this exact send, asked for once typing stops and refreshed every minute. `null` asks
 * for nothing. `quote` is only ever the answer for the details passed in, and is dropped when a refresh fails.
 */
export function useSendQuote(details: SendDetails | null): {
  quote: SendQuote | null;
  isQuoting: boolean;
  error: unknown;
  retry: () => void;
} {
  const { estimateWithdrawFee } = useCryptoApi();
  const wanted = details ? JSON.stringify([details.token, details.chain, details.address, details.amount]) : null;
  const [settled, setSettled] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setSettled(wanted), wanted === null ? 0 : QUOTE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [wanted]);

  const ready = wanted !== null && wanted === settled;
  const query = useQuery({
    queryKey: ['crypto-send-quote', wanted],
    queryFn: async (): Promise<SendQuote> => {
      if (!details) throw new Error('Nothing to estimate');
      const answer: unknown = await estimateWithdrawFee(details);
      const quote = readSendQuote(answer);
      // Same handling as no answer: the fee is never guessed
      if (!quote) throw Object.assign(new Error('Unreadable fee estimate'), { status: 502 });
      return quote;
    },
    enabled: ready,
    staleTime: QUOTE_REFRESH_MS / 2,
    gcTime: 0,
    refetchInterval: QUOTE_REFRESH_MS,
    retry: retryLostAnswer,
  });

  return {
    quote: ready && !query.isError ? (query.data ?? null) : null,
    isQuoting: wanted !== null && (!ready || query.isPending || (query.isError && query.isFetching)),
    error: ready && query.isError && !query.isFetching ? query.error : null,
    retry: () => void query.refetch(),
  };
}
