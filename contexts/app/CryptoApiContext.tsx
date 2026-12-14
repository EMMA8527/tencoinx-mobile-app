import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import createContextHook from "@nkzw/create-context-hook";
import { useAuth } from "@/contexts/AuthContext";
import { OVERVIEW_QUERY_KEY } from "@/contexts/ApiContext";
import { noteMoneyMoved } from "@/components/notifications/pushMoment";
import { api } from "@/services/api";
import { CryptoWalletAsset, CryptoWithdrawableAsset, SupportedToken, TradeAsset } from "@/types/crypto";
import { useCallback } from "react";
import { DEFAULT_TRANSACTION_ANALYTICS } from "@/types/transactions.types";

export const [CryptoApiProvider, useCryptoApi] = createContextHook(() => {

  const { getToken, isAuthenticated, isLoading: authLoading } = useAuth();
  const queryClient = useQueryClient();

  const { data: getTokensWithChainsQuery, isLoading: getTokensWithChainsQueryLoading, refetch: refetchGetTokensWithChains } = useQuery({
    queryKey: ["api", "crypto-tokens-with-chains"],
    queryFn: async (): Promise<SupportedToken[]> => {
      const token = await getToken();
      if (!token) return [];
      const res = await api.crypto.getTokensWithChains(token, {});
      console.log("---- fetch supported tokens ---- ")
      return res?.data;
    },
    refetchInterval: 1000 * 60 * 10, // 10 minute
    staleTime: 1000 * 60 * 20,
    enabled: !authLoading && isAuthenticated,
  });

  const getWalletAssets = useCallback(
    async (): Promise<{ assets: CryptoWalletAsset[], totalInUsd: 0 }> => {
      const token = await getToken();
      if (!token) return { assets: [], totalInUsd: 0 };
      const res = await api.crypto.getWalletAssets(token, {});
      return res?.data;
    },
    [getToken],
  );

  const { data: withdrawableAssetsQuery, isLoading: withdrawableAssetsDataLoading } = useQuery({
    queryKey: ["api", "withdrawable-assets-query"],
    queryFn: async (): Promise<CryptoWithdrawableAsset[]> => {
      const token = await getToken();
      if (!token) return [];
      const res = await api.crypto.getWithdrawableAssets(token, {});
      console.log("---- fetch withdrawable assets ---- ")
      return res?.data;
    },
    refetchInterval: 1000 * 60 * 1, // 1 minute
    staleTime: 1000 * 60 * 2,
    enabled: !authLoading && isAuthenticated,
  });

  const cryptoTransactionsQuery = useCallback(
    async (options?: {
      limit?: number;
      page?: number;
      period?: string;
      status?: string;
      search?: string;
      blockchain?: string;
      tokenSymbol?: string;
      type?: string;
    }) => {
      const token = await getToken();
      if (!token) return { items: [], analytics: DEFAULT_TRANSACTION_ANALYTICS, total: 0 };
      const res = await api.crypto.getTransactions(token, {
        period: "all",
        limit: 7,
        ...options,
      });
      return res?.data || { items: [], analytics: DEFAULT_TRANSACTION_ANALYTICS, total: 0 };
    },
    [getToken],
  );

  const getCryptoTransaction = useCallback(
    async (reference: string) => {
      const token = await getToken();
      if (!token) return null;
      const res = await api.crypto.getTransaction(token, reference);
      return res?.data;
    },
    [getToken],
  );

  const getWalletDepositAddress = useCallback(
    async (chain: string) => {
      const token = await getToken();
      if (!token) return { address: "", memo: undefined };
      const res = await api.crypto.getWalletDepositAddress(token, { chain });
      return res?.data;
    },
    [getToken],
  );

  const { mutateAsync: withdrawCrypto, isPending: withdrawCryptoPending } = useMutation({
    mutationFn: async (params: { idempotencyKey: string; token: string; chain: string; address: string; amount: string; pin: string }) => {
      const token = await getToken();
      if (!token) throw new Error("Unauthenticated");
      const res = await api.crypto.withdraw(token, params);
      return res?.data;
    },
    onSuccess: () => {
      noteMoneyMoved();
      queryClient.invalidateQueries({ queryKey: ["api", "crypto-transactions"] });
      queryClient.invalidateQueries({ queryKey: ["api", "withdrawable-assets-query"] });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEY });
    },
  });

  const buyTradeAssetsQuery = useCallback(
    async (): Promise<TradeAsset[]> => {
      const token = await getToken();
      if (!token) return [];
      const res = await api.crypto.getTradeAssets(token, "buy");
      return res?.data || [];
    },
    [getToken],
  );

  const sellTradeAssetsQuery = useCallback(
    async (): Promise<TradeAsset[]> => {
      const token = await getToken();
      if (!token) return [];
      const res = await api.crypto.getTradeAssets(token, "sell");
      return res?.data || [];
    },
    [getToken],
  );

  const { mutateAsync: buyCrypto, isPending: buyCryptoPending } = useMutation({
    mutationFn: async (params: { idempotencyKey: string; amount: number; token: string; network: string; pin: string; }) => {
      const token = await getToken();
      if (!token) throw new Error("Unauthenticated");
      const res = await api.crypto.buy(token, params);
      return res?.data;
    },
    onSuccess: () => {
      noteMoneyMoved();
      queryClient.invalidateQueries({ queryKey: ["api", "crypto-transactions"] });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEY });
    },
  });

  const { mutateAsync: sellCrypto, isPending: sellCryptoPending } = useMutation({
    mutationFn: async (params: { idempotencyKey: string; amount: number; token: string; network: string; pin: string; payoutAccountId: string; minFiatAmount: string; refundAddress?: string; }) => {
      const token = await getToken();
      if (!token) throw new Error("Unauthenticated");
      const res = await api.crypto.sell(token, params);
      return res?.data;
    },
    onSuccess: () => {
      noteMoneyMoved();
      queryClient.invalidateQueries({ queryKey: ["api", "crypto-transactions"] });
      queryClient.invalidateQueries({ queryKey: ["api", "trade-transactions"] });
      queryClient.invalidateQueries({ queryKey: ["api", "withdrawable-assets-query"] });
      queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEY });
    },
  });

  const getTradeQuote = useCallback(
    async (params: {
      action: 'buy' | 'sell';
      token: string;
      amount: number;
      network?: string;
      amountType?: 'fiat' | 'crypto';
      currency?: string;
    }) => {
      const token = await getToken();
      if (!token) return null;
      const res = await api.crypto.getTradeQuote(token, params);
      return res?.data;
    },
    [getToken],
  );

  const estimateWithdrawFee = useCallback(
    async (params: { token: string; chain: string; address: string; amount: string }) => {
      const token = await getToken();
      if (!token) return null;
      const res = await api.crypto.estimateWithdrawFee(token, params);
      return res?.data ?? null;
    },
    [getToken],
  );

  const getTradeRates = useCallback(
    async (params?: { currency?: string }) => {
      const token = await getToken();
      if (!token) return null;
      const res = await api.crypto.getTradeRates(token, params);
      return res?.data;
    },
    [getToken],
  );

  return {

    getTokensWithChainsData: getTokensWithChainsQuery || [],
    getTokensWithChainsLoading: getTokensWithChainsQueryLoading,
    getTokensWithChainsRefetch: refetchGetTokensWithChains,

    getWalletDepositAddress,

    getWalletAssets,

    withdrawableAssetsData: withdrawableAssetsQuery || [],
    withdrawableAssetsDataLoading,

    buyTradeAssetsQuery,
    getBuyTradeAssets: buyTradeAssetsQuery,
    sellTradeAssetsQuery,
    getSellTradeAssets: sellTradeAssetsQuery,

    cryptoTransactionsQuery,
    getCryptoTransactions: cryptoTransactionsQuery,
    getCryptoTransaction,

    getTradeQuote,
    getTradeRates,

    estimateWithdrawFee,
    withdrawCrypto,
    withdrawCryptoPending,

    buyCrypto,
    buyCryptoPending,

    sellCrypto,
    sellCryptoPending,

  };
});

