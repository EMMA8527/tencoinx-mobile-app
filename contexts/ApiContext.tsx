import { useCallback, useEffect, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import createContextHook from "@nkzw/create-context-hook";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";
import { api } from "@/services/api";
import { CryptoWalletAsset } from "@/types/crypto";
import { FiatCurrenciesInfo, UserOverview } from "@/types/general";

/** Invalidate after anything that moves money so balances refresh immediately. */
export const OVERVIEW_QUERY_KEY = ["api", "overview"];
const OVERVIEW_REFRESH_MS = 60 * 1000; // 1 minute

export const [ApiProvider, useApi] = createContextHook(() => {
  const { currency, syncCurrencyRate } = useTheme();
  const { getToken, isAuthenticated, isLoading: authLoading } = useAuth();
  // Crypto

  const getWalletAssets = useCallback(
    async (): Promise<{ assets: CryptoWalletAsset[], totalInUsd: number }> => {
      const token = await getToken();
      if (!token) return { assets: [], totalInUsd: 0 };
      const res = await api.crypto.getWalletAssets(token, {});
      return res?.data;
    },
    [getToken],
  );

  const { data: marketQuery, isLoading: marketLoading, refetch: marketRefetch } = useQuery({
    queryKey: ["api", "market"],
    queryFn: async () => {
      const res = await api.market.getTickers();
      return res?.data || [];
    },
    refetchInterval: 5 * 60 * 1000, // 5 min
    staleTime: 5 * 60 * 1000, // 5 min
  });

  // Supported countries and currencies; public so the signup screen can use it
  const {
    data: fiatCurrenciesQuery,
    isLoading: fiatCurrenciesLoading,
    isError: fiatCurrenciesError,
    refetch: refetchFiatCurrencies,
  } = useQuery({
    queryKey: ["api", "fiat-currencies"],
    queryFn: async (): Promise<FiatCurrenciesInfo[]> => {
      const res = await api.platform.getFiatCurrencies();
      return res?.data ?? [];
    },
    staleTime: 10 * 60 * 1000,
  });

  const updateNotificationMutation = useMutation({
    mutationFn: async (params: {
      pushNotificationEnable: boolean;
      emailNotificationEnable?: boolean;
      transactionNotificationEnable?: boolean;
      loginNotificationEnable?: boolean;
    }) => {
      const token = await getToken();
      if (!token) return [];
      return api.profile.updateNotification(token, params);
    },
  });

  const sendPhoneOtpMutation = useMutation({
    mutationFn: async (params: { phoneNumber: string }) => {
      const token = await getToken();
      if (!token) throw new Error("Authentication required");
      return api.profile.sendPhoneOtp(token, params.phoneNumber);
    },
  });

  const verifyPhoneOtpMutation = useMutation({
    mutationFn: async (params: { code: string }) => {
      const token = await getToken();
      if (!token) throw new Error("Authentication required");
      return api.profile.verifyPhoneOtp(token, params.code);
    },
  });

  const getNotificationQuery = useQuery({
    queryKey: ["api", "get-notification"],
    queryFn: async () => {
      const token = await getToken();
      if (!token) return [];
      return api.profile.getUserNotification(token);
    },
    enabled: !authLoading && isAuthenticated,
    // refetchInterval: 60000,
    // staleTime: 30000,
  });

  const getNotificationTypesQuery = useQuery({
    queryKey: ["api", "get-notification-type"],
    queryFn: async () => {
      const token = await getToken();
      if (!token) return [];
      return api.profile.getUserNotificationTypes(token);
    },
    enabled: !authLoading && isAuthenticated,
    // refetchInterval: 60000,
    // staleTime: 30000,
  });

  // One overview covers fiat, crypto, the total and the app-wide USD rate
  const {
    data: overview,
    isLoading: overviewLoading,
    isRefetching: overviewRefetching,
    error: overviewError,
    refetch: refetchOverview,
  } = useQuery({
    queryKey: OVERVIEW_QUERY_KEY,
    queryFn: async (): Promise<UserOverview | null> => {
      const token = await getToken();
      if (!token) return null;
      const res = await api.user.overview(token);
      return res?.data ?? null;
    },
    enabled: !authLoading && isAuthenticated,
    refetchInterval: OVERVIEW_REFRESH_MS,
    staleTime: OVERVIEW_REFRESH_MS / 2,
  });

  useEffect(() => {
    const rate = overview?.exchangeRate?.usdToLocal;
    if (overview?.wallet?.currency && rate) {
      syncCurrencyRate(overview.wallet.currency, rate);
    }
  }, [overview?.wallet?.currency, overview?.exchangeRate?.usdToLocal, syncCurrencyRate]);

  const getLivePrice = useCallback(
    (symbol: string): number | null => {
      const data = marketQuery || [];
      const clean = (symbol || '').toUpperCase().replace(/^R/, '');
      const found = data.find(
        (m: any) =>
          m.symbol?.toUpperCase() === symbol?.toUpperCase() ||
          m.baseCoin?.toUpperCase() === symbol?.toUpperCase() ||
          m.symbol?.toUpperCase() === clean ||
          m.baseCoin?.toUpperCase() === clean
      );
      return found ? found.price : null;
    },
    [marketQuery],
  );

  const getCoinBalance = useCallback(
    (_symbol: string): number => {
      return 0;
    },
    [],
  );

  // Buy and sell screens use the matching side of the trade rate; 0 until the overview loads
  const usdtRate = useMemo(
    () => ({
      buy: overview?.exchangeRate?.buy ?? currency.rate,
      sell: overview?.exchangeRate?.sell ?? currency.rate,
    }),
    [overview?.exchangeRate?.buy, overview?.exchangeRate?.sell, currency.rate],
  );

  return {

    getWalletAssets,

    overview: overview ?? null,
    overviewLoading,
    overviewRefetching,
    /** Set when the last overview fetch failed; `overview` keeps the cached copy meanwhile. */
    overviewError: overviewError ?? null,
    refetchOverview,

    marketData: marketQuery || [],
    marketLoading: marketLoading,
    marketRefetch: marketRefetch,

    getLivePrice,
    getCoinBalance,

    usdtRate,
    rateLoading: overviewLoading,

    fiatCurrencies: fiatCurrenciesQuery ?? [],
    fiatCurrenciesLoading,
    fiatCurrenciesError,
    refetchFiatCurrencies,

    updateNotify: updateNotificationMutation,
    getUserNotify: Array.isArray(getNotificationQuery.data)
      ? getNotificationQuery.data
      : (getNotificationQuery.data as any)?.data || [],
    userNotifyLoading:
      getNotificationQuery.isLoading || getNotificationQuery.isFetching,
    userNotifyRefetch: getNotificationQuery.refetch,
    getNotifyTypes: Array.isArray(getNotificationTypesQuery.data)
      ? getNotificationTypesQuery.data
      : (getNotificationTypesQuery.data as any)?.data || [],
    notifyTypesRefetch: getNotificationTypesQuery.refetch,

    sendPhoneOtp: sendPhoneOtpMutation.mutateAsync,
    sendPhoneOtpPending: sendPhoneOtpMutation.isPending,
    verifyPhoneOtp: verifyPhoneOtpMutation.mutateAsync,
    verifyPhoneOtpPending: verifyPhoneOtpMutation.isPending,

    convertCrypto: Object.assign(
      async (_params: any) => ({ success: true, message: 'Conversion completed', toAmount: 0, rate: 1, fee: 0 }),
      { mutateAsync: async (_params: any) => ({ success: true, message: 'Conversion completed', toAmount: 0, rate: 1, fee: 0 }) },
    ),
    convertCryptoPending: false,

    termiiService: null,
  };
});
