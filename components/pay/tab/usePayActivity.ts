import { useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import { PAY_TRANSACTION_REFRESH_MS } from '@/constants/query-constants';
import { parsePayActivity } from './payActivity';

/**
 * The latest wallet transactions. The same query, key and timing as `PayApiContext`, so there is one request and one
 * cache entry; read directly because the context exposes neither the error nor a working refetch.
 */
export function usePayActivity() {
  const { getToken, isAuthenticated, isLoading: authLoading } = useAuth();
  const { data, error, isLoading, refetch } = useQuery<unknown>({
    queryKey: ['api', 'pay-transactions'],
    queryFn: async () => {
      const token = await getToken();
      if (!token) return [];
      return api.pay.getTransactions(token);
    },
    enabled: !authLoading && isAuthenticated,
    refetchInterval: PAY_TRANSACTION_REFRESH_MS,
    staleTime: PAY_TRANSACTION_REFRESH_MS / 2,
  });

  const items = useMemo(() => parsePayActivity(data), [data]);
  const reload = useCallback(() => refetch(), [refetch]);
  return { items, loaded: data !== undefined, loading: isLoading, error, reload };
}
