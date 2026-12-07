import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import createContextHook from "@nkzw/create-context-hook";
import secureStorage from "@/utils/secureStorage";
import { api } from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import { STORAGE_KEYS } from "@/types/general";
import { PlatformStatus, TransactionLimits } from "@/types/platform";

export type { PlatformStatus, TransactionLimits };

const PLATFORM_SETTINGS_QUERY_KEY = ["api", "platform-settings"];
const REFRESH_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 hours

interface StoredPlatformSettings {
  data: PlatformStatus;
  fetchedAt: number;
}

// Used until the settings have been fetched after login.
const UNLOADED_PLATFORM_STATUS: PlatformStatus = {
  fiatWithdrawalsEnabled: true,
  cryptoWithdrawalsEnabled: true,
  fiatDepositsEnabled: true,
  fiatSendEnabled: true,
  cryptoDepositsEnabled: true,
  tradingEnabled: true,
  cardsEnabled: true,
  maintenanceMode: false,
  maintenanceMessage: "",
  cryptoBuyMin: 0,
  cryptoBuyMax: Number.POSITIVE_INFINITY,
  cryptoSellMin: 0,
  cryptoSellMax: Number.POSITIVE_INFINITY,
  cryptoSendMin: 0,
  cryptoSendMax: Number.POSITIVE_INFINITY,
  cryptoConvertMin: 0,
  cryptoConvertMax: Number.POSITIVE_INFINITY,
  fiatDepositMax: Number.POSITIVE_INFINITY,
  fiatWithdrawMin: 0,
  fiatWithdrawMax: Number.POSITIVE_INFINITY,
  fiatSendMin: 0,
  fiatSendMax: Number.POSITIVE_INFINITY,
  cardFundMin: 0,
  cardFundMax: Number.POSITIVE_INFINITY,
  cardWithdrawMin: 0,
  cardWithdrawMax: Number.POSITIVE_INFINITY,
  fiatWithdrawFeePercent: 0,
  cryptoBuyFeePercent: 0,
  cryptoSellFeePercent: 0,
};

export const [RemoteConfigProvider, useRemoteConfig] = createContextHook(() => {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const [storageChecked, setStorageChecked] = useState(false);

  // Seed the query with the stored copy so it is only refetched once it is 6 hours old.
  useEffect(() => {
    secureStorage
      .getItem(STORAGE_KEYS.PLATFORM_STATUS)
      .then((value) => {
        if (!value) return;
        const stored: StoredPlatformSettings = JSON.parse(value);
        queryClient.setQueryData(PLATFORM_SETTINGS_QUERY_KEY, stored.data, {
          updatedAt: stored.fetchedAt,
        });
      })
      .catch(() => { })
      .finally(() => setStorageChecked(true));
  }, [queryClient]);

  useEffect(() => {
    if (authLoading || isAuthenticated) return;
    queryClient.removeQueries({ queryKey: PLATFORM_SETTINGS_QUERY_KEY });
    void secureStorage.removeItem(STORAGE_KEYS.PLATFORM_STATUS);
  }, [authLoading, isAuthenticated, queryClient]);

  const { data, isFetched, refetch } = useQuery({
    queryKey: PLATFORM_SETTINGS_QUERY_KEY,
    queryFn: async (): Promise<PlatformStatus> => {
      const res = await api.platform.getSettings();
      const stored: StoredPlatformSettings = { data: res.data, fetchedAt: Date.now() };
      void secureStorage.setItem(STORAGE_KEYS.PLATFORM_STATUS, JSON.stringify(stored));
      return res.data;
    },
    enabled: isAuthenticated && storageChecked,
    staleTime: REFRESH_INTERVAL_MS,
    refetchInterval: REFRESH_INTERVAL_MS,
    refetchOnWindowFocus: false,
  });

  const platformStatus: PlatformStatus = useMemo(
    () => ({ ...UNLOADED_PLATFORM_STATUS, ...data }),
    [data],
  );

  return useMemo(
    () => ({
      isLoaded: isFetched || !!data,
      platformStatus,
      refetchPlatformStatus: refetch,
    }),
    [isFetched, data, platformStatus, refetch],
  );
});
